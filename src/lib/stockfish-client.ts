import type { PositionEval } from "./types";
import {
  buildPositionEval,
  getSideToMoveFromFen,
  parseUciInfoLine,
  type ParsedUciInfo,
} from "./uci";

export interface AnalyzeOptions {
  depth?: number;
  movetimeMs?: number;
  multiPv?: number;
  searchMoves?: string[];
  signal?: AbortSignal;
}

export interface EngineAnalyzer {
  init(): Promise<void>;
  analyzePosition(fen: string, options?: AnalyzeOptions): Promise<PositionEval | null>;
  terminate(): void;
}

export const STOCKFISH_WORKER_PATH = "/engine/stockfish-19-lite-single.js";

export class StockfishWorkerClient implements EngineAnalyzer {
  private worker: Worker | null = null;
  private ready = false;
  private multiPv = 3;
  private listeners = new Set<(line: string) => void>();

  async init(): Promise<void> {
    if (this.ready && this.worker) return;
    if (typeof Worker === "undefined") {
      throw new Error("Web Workers are not supported in this browser.");
    }

    const worker = new Worker(STOCKFISH_WORKER_PATH);
    this.worker = worker;

    worker.onmessage = (event: MessageEvent<unknown>) => {
      const raw = typeof event.data === "string" ? event.data : String(event.data ?? "");
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        for (const listener of this.listeners) {
          listener(trimmed);
        }
      }
    };

    worker.onerror = (event) => {
      console.error("Stockfish worker error:", event.message);
    };

    await this.sendAndWait("uci", (line) => line === "uciok", 15000);
    worker.postMessage(`setoption name MultiPV value ${this.multiPv}`);
    worker.postMessage("setoption name Hash value 32");
    await this.sendAndWait("isready", (line) => line === "readyok", 15000);
    this.ready = true;
  }

  async analyzePosition(
    fen: string,
    options: AnalyzeOptions = {}
  ): Promise<PositionEval | null> {
    const depth = options.depth ?? 13;
    const movetimeMs = options.movetimeMs ?? 450;
    const searchMoves = options.searchMoves?.filter(Boolean);
    if (options.searchMoves && (!searchMoves || searchMoves.length === 0)) {
      return null;
    }
    const requestedMultiPv = options.multiPv ?? 3;
    const multiPv = searchMoves
      ? Math.max(1, Math.min(requestedMultiPv, searchMoves.length))
      : requestedMultiPv;
    const signal = options.signal;

    if (signal?.aborted) {
      throw new DOMException("Analysis cancelled", "AbortError");
    }

    await this.init();
    const worker = this.worker;
    if (!worker) {
      throw new Error("Stockfish worker is not running.");
    }

    if (multiPv !== this.multiPv) {
      this.multiPv = multiPv;
      worker.postMessage(`setoption name MultiPV value ${multiPv}`);
      await this.sendAndWait("isready", (line) => line === "readyok", 10000);
    }

    const sideToMove = getSideToMoveFromFen(fen);
    const linesByMultipv = new Map<number, ParsedUciInfo>();

    return new Promise<PositionEval | null>((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        this.listeners.delete(onLine);
        clearTimeout(safetyTimer);
        signal?.removeEventListener("abort", onAbort);
      };

      const finish = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(buildPositionEval(fen, linesByMultipv, multiPv));
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        worker.postMessage("stop");
        reject(new DOMException("Analysis cancelled", "AbortError"));
      };

      const onLine = (line: string) => {
        const parsed = parseUciInfoLine(line, sideToMove);
        if (parsed) {
          const existing = linesByMultipv.get(parsed.multipv);
          if (!existing || parsed.depth >= existing.depth) {
            linesByMultipv.set(parsed.multipv, parsed);
          }
          return;
        }

        if (line.startsWith("bestmove ")) {
          finish();
        }
      };

      const safetyTimer = setTimeout(() => {
        worker.postMessage("stop");
        setTimeout(finish, 120);
      }, movetimeMs + 3500);

      signal?.addEventListener("abort", onAbort, { once: true });
      this.listeners.add(onLine);

      worker.postMessage(`position fen ${fen}`);
      const goCmd = searchMoves
        ? `go depth ${depth} movetime ${movetimeMs} searchmoves ${searchMoves.join(" ")}`
        : `go depth ${depth} movetime ${movetimeMs}`;
      worker.postMessage(goCmd);
    });
  }

  terminate(): void {
    if (this.worker) {
      this.worker.postMessage("quit");
      this.worker.terminate();
      this.worker = null;
    }
    this.ready = false;
    this.listeners.clear();
  }

  private sendAndWait(
    command: string,
    predicate: (line: string) => boolean,
    timeoutMs: number
  ): Promise<void> {
    const worker = this.worker;
    if (!worker) {
      return Promise.reject(new Error("Stockfish worker is not initialized."));
    }

    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(onLine);
        reject(new Error(`Timed out waiting for Stockfish response to "${command}".`));
      }, timeoutMs);

      const onLine = (line: string) => {
        if (predicate(line)) {
          clearTimeout(timer);
          this.listeners.delete(onLine);
          resolve();
        }
      };

      this.listeners.add(onLine);
      worker.postMessage(command);
    });
  }
}
