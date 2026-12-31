import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_PATH = path.resolve(
  __dirname,
  "../node_modules/stockfish/bin/stockfish-19-lite-single.js"
);

export class NodeStockfishEngine {
  constructor(uciHelpers) {
    this.uci = uciHelpers;
    this.proc = null;
    this.ready = false;
    this.multiPv = 3;
    this.listeners = new Set();
    this.buffer = "";
  }

  async init() {
    if (this.ready && this.proc) return;
    const proc = spawn(process.execPath, [ENGINE_PATH], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.proc = proc;

    proc.stdout.setEncoding("utf8");
    proc.stdout.on("data", (chunk) => {
      this.buffer += chunk;
      const lines = this.buffer.split(/\r?\n/);
      this.buffer = lines.pop() ?? "";
      for (const raw of lines) {
        const trimmed = raw.trim();
        if (!trimmed) continue;
        for (const listener of this.listeners) {
          listener(trimmed);
        }
      }
    });

    await this.sendAndWait("uci", (line) => line === "uciok", 15000);
    proc.stdin.write(`setoption name MultiPV value ${this.multiPv}\n`);
    proc.stdin.write("setoption name Hash value 32\n");
    await this.sendAndWait("isready", (line) => line === "readyok", 15000);
    this.ready = true;
  }

  async analyzePosition(fen, options = {}) {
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

    await this.init();
    const proc = this.proc;
    if (!proc) throw new Error("Stockfish process is not running.");

    if (multiPv !== this.multiPv) {
      this.multiPv = multiPv;
      proc.stdin.write(`setoption name MultiPV value ${multiPv}\n`);
      await this.sendAndWait("isready", (line) => line === "readyok", 10000);
    }

    const sideToMove = this.uci.getSideToMoveFromFen(fen);
    const linesByMultipv = new Map();

    return new Promise((resolve) => {
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        this.listeners.delete(onLine);
        resolve(this.uci.buildPositionEval(fen, linesByMultipv, multiPv));
      };

      const onLine = (line) => {
        const parsed = this.uci.parseUciInfoLine(line, sideToMove);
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
        proc.stdin.write("stop\n");
        setTimeout(finish, 150);
      }, movetimeMs + 3500);

      this.listeners.add(onLine);
      proc.stdin.write(`position fen ${fen}\n`);
      const goCmd = searchMoves
        ? `go depth ${depth} movetime ${movetimeMs} searchmoves ${searchMoves.join(" ")}\n`
        : `go depth ${depth} movetime ${movetimeMs}\n`;
      proc.stdin.write(goCmd);
    });
  }

  terminate() {
    if (this.proc) {
      try {
        this.proc.stdin.write("quit\n");
      } catch {}
      this.proc.kill();
      this.proc = null;
    }
    this.ready = false;
    this.listeners.clear();
  }

  sendAndWait(command, predicate, timeoutMs) {
    const proc = this.proc;
    if (!proc) return Promise.reject(new Error("Stockfish process is not started."));

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(onLine);
        reject(new Error(`Timed out waiting for "${command}".`));
      }, timeoutMs);

      const onLine = (line) => {
        if (predicate(line)) {
          clearTimeout(timer);
          this.listeners.delete(onLine);
          resolve();
        }
      };

      this.listeners.add(onLine);
      proc.stdin.write(`${command}\n`);
    });
  }
}
