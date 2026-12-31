import type { ExplanationFacts } from "./explain/types";

export type MoveLabel =
  | "book"
  | "best"
  | "great"
  | "good"
  | "meh"
  | "bad"
  | "blunder";

export type SideColor = "w" | "b";

export type Score =
  | { type: "cp"; value: number }
  | { type: "mate"; value: number };

export interface EngineLine {
  multipv: number;
  score: Score;
  bestMoveUci: string;
  bestMoveSan: string;
  pvUci: string[];
  pvSan: string[];
}

export interface PositionEval {
  depth: number;
  score: Score;
  winChanceWhite: number;
  lines: EngineLine[];
}

export interface OpeningInfo {
  eco: string;
  name: string;
}

export interface MoveAnalysis {
  ply: number;
  moveNumber: number;
  color: SideColor;
  san: string;
  uci: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  evalBefore: PositionEval | null;
  evalAfter: PositionEval | null;
  winChanceBefore: number | null;
  winChanceAfter: number | null;
  winChanceLost: number | null;
  label: MoveLabel | null;
  opening?: OpeningInfo;
  explanation?: ExplanationFacts;
}

export interface GameMetadata {
  white: string;
  black: string;
  whiteElo?: string;
  blackElo?: string;
  result: string;
  date?: string;
  event?: string;
  opening?: OpeningInfo;
}

export interface SideSummary {
  accuracy: number | null;
  counts: Record<MoveLabel, number>;
}

export interface ReviewSummary {
  white: SideSummary;
  black: SideSummary;
}

export interface GameReview {
  id: string;
  pgn: string;
  metadata: GameMetadata;
  startingFen: string;
  startingEval: PositionEval | null;
  moves: MoveAnalysis[];
  summary: ReviewSummary;
  analyzedAt: number;
  status: "analyzing" | "complete";
}
