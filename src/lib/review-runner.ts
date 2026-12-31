import { Chess } from "chess.js";
import type { EngineAnalyzer } from "./stockfish-client";
import type { GameReview, MoveAnalysis, PositionEval } from "./types";
import { createInitialReview, type ParsedGame } from "./pgn";
import {
  classifyMove,
  computeReviewSummary,
  scoreToWinChanceWhite,
  winChanceForSide,
} from "./win-chance";

export interface RunReviewOptions {
  depth?: number;
  movetimeMs?: number;
  multiPv?: number;
  signal?: AbortSignal;
  onProgress?: (progress: {
    review: GameReview;
    completedPositions: number;
    totalPositions: number;
  }) => void;
}

export function getTerminalPositionEval(fen: string): PositionEval | null {
  const chess = new Chess(fen);
  if (!chess.isGameOver()) return null;

  if (chess.isCheckmate()) {
    const winnerIsWhite = chess.turn() === "b";
    const score = { type: "mate" as const, value: winnerIsWhite ? 1 : -1 };
    return {
      depth: 0,
      score,
      winChanceWhite: scoreToWinChanceWhite(score),
      lines: [],
    };
  }

  const score = { type: "cp" as const, value: 0 };
  return {
    depth: 0,
    score,
    winChanceWhite: 50,
    lines: [],
  };
}

export async function runGameReview(
  parsed: ParsedGame,
  engine: EngineAnalyzer,
  options: RunReviewOptions = {}
): Promise<GameReview> {
  const depth = options.depth ?? 13;
  const movetimeMs = options.movetimeMs ?? 450;
  const multiPv = options.multiPv ?? 3;
  const signal = options.signal;

  const baseReview = createInitialReview(parsed);
  const totalPositions = parsed.moves.length + 1;

  const evaluateFen = async (fen: string): Promise<PositionEval> => {
    const terminal = getTerminalPositionEval(fen);
    if (terminal) return terminal;

    const evaluated = await engine.analyzePosition(fen, {
      depth,
      movetimeMs,
      multiPv,
      signal,
    });

    if (evaluated) return evaluated;

    return {
      depth: 0,
      score: { type: "cp", value: 0 },
      winChanceWhite: 50,
      lines: [],
    };
  };

  await engine.init();

  const startingEval = await evaluateFen(parsed.startingFen);
  let prevEval = startingEval;
  const updatedMoves: MoveAnalysis[] = parsed.moves.map((m) => ({ ...m }));

  options.onProgress?.({
    review: {
      ...baseReview,
      startingEval,
      moves: updatedMoves.map((m) => ({ ...m })),
      summary: computeReviewSummary(updatedMoves),
      status: "analyzing",
    },
    completedPositions: 1,
    totalPositions,
  });

  for (let i = 0; i < updatedMoves.length; i++) {
    if (signal?.aborted) {
      throw new DOMException("Analysis cancelled", "AbortError");
    }

    const move = updatedMoves[i];
    const currEval = await evaluateFen(move.fenAfter);

    const winChanceBefore = winChanceForSide(prevEval.winChanceWhite, move.color);
    const winChanceAfter = winChanceForSide(currEval.winChanceWhite, move.color);
    const bestMoveUci = prevEval.lines[0]?.bestMoveUci;
    const isBestMove = Boolean(bestMoveUci && bestMoveUci === move.uci);
    const isBook = move.ply <= parsed.bookPlies;

    const { label, winChanceLost } = classifyMove({
      winChanceBefore,
      winChanceAfter,
      isBook,
      isBestMove,
    });

    updatedMoves[i] = {
      ...move,
      evalBefore: prevEval,
      evalAfter: currEval,
      winChanceBefore,
      winChanceAfter,
      winChanceLost,
      label,
    };

    prevEval = currEval;

    const isLast = i === updatedMoves.length - 1;
    const snapshot: GameReview = {
      ...baseReview,
      startingEval,
      moves: updatedMoves.map((m) => ({ ...m })),
      summary: computeReviewSummary(updatedMoves),
      analyzedAt: Date.now(),
      status: isLast ? "complete" : "analyzing",
    };

    options.onProgress?.({
      review: snapshot,
      completedPositions: i + 2,
      totalPositions,
    });

    if (isLast) {
      return snapshot;
    }
  }

  return {
    ...baseReview,
    startingEval,
    moves: updatedMoves,
    summary: computeReviewSummary(updatedMoves),
    analyzedAt: Date.now(),
    status: "complete",
  };
}
