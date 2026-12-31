import type {
  MoveAnalysis,
  MoveLabel,
  ReviewSummary,
  Score,
  SideColor,
  SideSummary,
} from "./types";

const WIN_CHANCE_MULTIPLIER = -0.00368208;

export function scoreToWinChanceWhite(score: Score): number {
  if (score.type === "mate") {
    if (score.value > 0) return 100;
    if (score.value < 0) return 0;
    return 50;
  }

  const raw = 50 + 50 * (2 / (1 + Math.exp(WIN_CHANCE_MULTIPLIER * score.value)) - 1);
  return Math.max(0, Math.min(100, raw));
}

export function winChanceForSide(winChanceWhite: number, color: SideColor): number {
  return color === "w" ? winChanceWhite : 100 - winChanceWhite;
}

export function classifyMove(params: {
  winChanceBefore: number;
  winChanceAfter: number;
  isBook: boolean;
  isBestMove: boolean;
}): { label: MoveLabel; winChanceLost: number } {
  const { winChanceBefore, winChanceAfter, isBook, isBestMove } = params;
  const rawLost = Math.max(0, winChanceBefore - winChanceAfter);

  if (isBook) {
    return { label: "book", winChanceLost: round2(rawLost) };
  }

  if (isBestMove || rawLost === 0) {
    return { label: "best", winChanceLost: 0 };
  }

  const lost = round2(rawLost);
  if (lost <= 2) return { label: "great", winChanceLost: lost };
  if (lost <= 5) return { label: "good", winChanceLost: lost };
  if (lost <= 10) return { label: "meh", winChanceLost: lost };
  if (lost <= 20) return { label: "bad", winChanceLost: lost };
  return { label: "blunder", winChanceLost: lost };
}

export function moveAccuracyFromLoss(winChanceLost: number): number {
  const clampedLoss = Math.max(0, winChanceLost);
  const acc = 103.1668 * Math.exp(-0.04354 * clampedLoss) - 3.1669;
  return Math.max(0, Math.min(100, acc));
}

export function emptyLabelCounts(): Record<MoveLabel, number> {
  return {
    book: 0,
    best: 0,
    great: 0,
    good: 0,
    meh: 0,
    bad: 0,
    blunder: 0,
  };
}

function summarizeSide(moves: MoveAnalysis[], color: SideColor): SideSummary {
  const counts = emptyLabelCounts();
  const accuracies: number[] = [];

  for (const move of moves) {
    if (move.color !== color || !move.label) continue;
    counts[move.label] += 1;
    if (move.label === "book") {
      accuracies.push(100);
    } else if (move.winChanceLost !== null) {
      accuracies.push(moveAccuracyFromLoss(move.winChanceLost));
    }
  }

  const accuracy =
    accuracies.length > 0
      ? round1(accuracies.reduce((sum, val) => sum + val, 0) / accuracies.length)
      : null;

  return { accuracy, counts };
}

export function computeReviewSummary(moves: MoveAnalysis[]): ReviewSummary {
  return {
    white: summarizeSide(moves, "w"),
    black: summarizeSide(moves, "b"),
  };
}

export function formatScore(score: Score): string {
  if (score.type === "mate") {
    const sign = score.value > 0 ? "+" : "-";
    return `${sign}M${Math.abs(score.value)}`;
  }
  const absRounded = Math.round(Math.abs(score.value) / 10) / 10;
  if (absRounded === 0) return "0.0";
  const sign = score.value > 0 ? "+" : "-";
  return `${sign}${absRounded.toFixed(1)}`;
}

export function isBigMoment(label: MoveLabel | null): boolean {
  return label === "bad" || label === "blunder";
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
