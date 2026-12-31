import type { EngineAnalyzer } from "../stockfish-client";
import type { MoveAnalysis, PositionEval } from "../types";
import { scoreToWinChanceWhite, winChanceForSide } from "../win-chance";
import { getLegalMovesUci } from "./board-utils";
import type { CounterfactualProof, TacticDetail } from "./types";

export interface CounterfactualOptions {
  depth?: number;
  movetimeMs?: number;
  signal?: AbortSignal;
}

export async function verifyTacticCounterfactual(params: {
  move: MoveAnalysis;
  evalAfter: PositionEval;
  tactic: TacticDetail;
  winChanceBefore: number;
  winChanceAfter: number;
  winChanceLost: number;
  engine: EngineAnalyzer;
  options?: CounterfactualOptions;
}): Promise<CounterfactualProof> {
  const {
    move,
    evalAfter,
    tactic,
    winChanceBefore,
    winChanceAfter,
    winChanceLost,
    engine,
    options,
  } = params;

  const excludedSet = new Set(tactic.excludedMovesUci);
  const allLegal = getLegalMovesUci(move.fenAfter);
  const allowedMoves = allLegal.filter((uci) => !excludedSet.has(uci));

  if (allowedMoves.length === 0) {
    return {
      verified: true,
      excludedMovesUci: tactic.excludedMovesUci,
      excludedMoveSan: tactic.refutationMoveSan,
      alternativeMoveUci: null,
      alternativeMoveSan: null,
      winChanceWithoutRefutation: winChanceBefore,
      winChanceBefore,
      winChanceAfter,
      remainingLoss: 0,
      explainedLoss: winChanceLost,
    };
  }

  let altMoveUci: string | null = null;
  let altMoveSan: string | null = null;
  let altScore = evalAfter.score;
  let usedCachedMultiPv = false;

  if (
    evalAfter.depth >= 10 &&
    evalAfter.lines.length >= 2 &&
    excludedSet.has(evalAfter.lines[0].bestMoveUci)
  ) {
    const firstAllowedLine = evalAfter.lines.find(
      (line) => !excludedSet.has(line.bestMoveUci)
    );
    if (firstAllowedLine) {
      altMoveUci = firstAllowedLine.bestMoveUci;
      altMoveSan = firstAllowedLine.bestMoveSan;
      altScore = firstAllowedLine.score;
      usedCachedMultiPv = true;
    }
  }

  if (!usedCachedMultiPv) {
    const altEval = await engine.analyzePosition(move.fenAfter, {
      depth: options?.depth ?? 11,
      movetimeMs: options?.movetimeMs ?? 260,
      multiPv: 1,
      searchMoves: allowedMoves,
      signal: options?.signal,
    });

    if (altEval && altEval.lines.length > 0) {
      altMoveUci = altEval.lines[0].bestMoveUci;
      altMoveSan = altEval.lines[0].bestMoveSan;
      altScore = altEval.score;
    } else if (altEval) {
      altScore = altEval.score;
    } else {
      return {
        verified: false,
        excludedMovesUci: tactic.excludedMovesUci,
        excludedMoveSan: tactic.refutationMoveSan,
        alternativeMoveUci: null,
        alternativeMoveSan: null,
        winChanceWithoutRefutation: winChanceAfter,
        winChanceBefore,
        winChanceAfter,
        remainingLoss: winChanceLost,
        explainedLoss: 0,
      };
    }
  }

  const winChanceWithout = round2(
    winChanceForSide(scoreToWinChanceWhite(altScore), move.color)
  );
  const remainingLoss = round2(Math.max(0, winChanceBefore - winChanceWithout));
  const explainedLoss = round2(Math.max(0, winChanceWithout - winChanceAfter));

  const maxAllowedRemaining = Math.min(5.0, winChanceLost * 0.45);
  const passesStrict =
    remainingLoss <= maxAllowedRemaining &&
    explainedLoss >= Math.max(3.5, winChanceLost * 0.5);
  const passesMajorBlunder =
    winChanceLost >= 20 &&
    remainingLoss <= 7.0 &&
    explainedLoss >= winChanceLost * 0.72;

  return {
    verified: passesStrict || passesMajorBlunder,
    excludedMovesUci: tactic.excludedMovesUci,
    excludedMoveSan: tactic.refutationMoveSan,
    alternativeMoveUci: altMoveUci,
    alternativeMoveSan: altMoveSan,
    winChanceWithoutRefutation: winChanceWithout,
    winChanceBefore,
    winChanceAfter,
    remainingLoss,
    explainedLoss,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
