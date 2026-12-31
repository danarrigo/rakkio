import type { PieceSymbol, Square } from "chess.js";
import type { Score, SideColor } from "../types";

export type MistakeLabel = "meh" | "bad" | "blunder";

export type TacticKind =
  | "hanging_piece"
  | "lost_defender"
  | "fork"
  | "pin"
  | "skewer"
  | "mate_threat";

export type ExplanationPattern = TacticKind | "positional" | "eval_swing";

export type PositionalTheme =
  | "material_loss"
  | "passed_pawn_allowed"
  | "passed_pawn_missed"
  | "king_safety"
  | "trapped_or_passive_piece"
  | "pawn_structure";

export interface PieceRef {
  type: PieceSymbol;
  color: SideColor;
  square: Square;
  name: string;
}

export interface LinePreview {
  startFen: string;
  score: Score;
  movesUci: string[];
  movesSan: string[];
}

export interface TacticDetail {
  kind: TacticKind;
  refutationMoveUci: string;
  refutationMoveSan: string;
  excludedMovesUci: string[];
  attacker?: PieceRef;
  targets?: PieceRef[];
  victim?: PieceRef;
  victimMovedByPlayedMove?: boolean;
  underDefended?: boolean;
  pinnedPiece?: PieceRef;
  shieldedPiece?: PieceRef;
  walkedIntoPin?: boolean;
  lostDefender?: PieceRef;
  lostDefenderMode?: "removed" | "blocked" | "overloaded";
  defendedSquare?: Square;
  mateIn?: number;
  materialGainCp: number;
  winningSequenceSan: string[];
}

export interface CounterfactualProof {
  verified: boolean;
  excludedMovesUci: string[];
  excludedMoveSan: string;
  alternativeMoveUci: string | null;
  alternativeMoveSan: string | null;
  winChanceWithoutRefutation: number;
  winChanceBefore: number;
  winChanceAfter: number;
  remainingLoss: number;
  explainedLoss: number;
}

export interface PositionalDiff {
  theme: PositionalTheme;
  horizonPlies: number;
  earliestPlyOffset: number;
  earliestMoveSan: string | null;
  materialDeltaCp: number;
  targetSquare?: Square;
  targetFile?: string;
  piece?: PieceRef;
  detailText?: string;
  metrics: Record<string, string | number | boolean>;
}

export interface RealGameFollowUp {
  ply: number;
  moveNumber: number;
  color: SideColor;
  san: string;
  immediate: boolean;
  targetSquare?: Square;
  capturedPiece?: string;
  sentence: string;
}

export interface ExplanationFacts {
  version: 1;
  ply: number;
  moveNumber: number;
  color: SideColor;
  playedMoveSan: string;
  playedMoveUci: string;
  bestMoveSan: string;
  bestMoveUci: string;
  label: MistakeLabel;
  pattern: ExplanationPattern;
  verified: boolean;
  winChanceBefore: number;
  winChanceAfter: number;
  winChanceLost: number;
  evalBefore: Score;
  evalAfter: Score;
  materialGainCp: number;
  refutationMoveSan: string | null;
  refutationMoveUci: string | null;
  bestLine: LinePreview;
  refutationLine: LinePreview;
  tactic?: TacticDetail;
  counterfactual?: CounterfactualProof;
  positional?: PositionalDiff;
  followUp?: RealGameFollowUp;
  sentence: string;
  followUpSentence?: string;
  computedAt: number;
  durationMs: number;
}
