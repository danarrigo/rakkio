import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import type { SideColor } from "../types";
import type { PieceRef } from "./types";

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

const FILES = "abcdefgh";

const ORTHOGONAL_DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const DIAGONAL_DIRS: readonly [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

const KNIGHT_OFFSETS: readonly [number, number][] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

const KING_OFFSETS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export function oppositeColor(color: SideColor): SideColor {
  return color === "w" ? "b" : "w";
}

export function sideName(color: SideColor): "White" | "Black" {
  return color === "w" ? "White" : "Black";
}

export function squareToCoords(square: Square): [number, number] {
  return [FILES.indexOf(square[0]), Number.parseInt(square[1], 10) - 1];
}

export function coordsToSquare(file: number, rank: number): Square | null {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}` as Square;
}

export function pieceValue(type: PieceSymbol): number {
  return PIECE_VALUES[type];
}

export function pieceName(type: PieceSymbol): string {
  return PIECE_NAMES[type];
}

export function makePieceRef(
  type: PieceSymbol,
  color: SideColor,
  square: Square
): PieceRef {
  return {
    type,
    color,
    square,
    name: PIECE_NAMES[type],
  };
}

export function getPieceAt(chess: Chess, square: Square): PieceRef | null {
  const piece = chess.get(square);
  if (!piece) return null;
  return makePieceRef(piece.type, piece.color, square);
}

export function getAllPieces(chess: Chess, color?: SideColor): PieceRef[] {
  const pieces: PieceRef[] = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      if (color && cell.color !== color) continue;
      pieces.push(makePieceRef(cell.type, cell.color, cell.square));
    }
  }
  return pieces;
}

export function getKingSquare(chess: Chess, color: SideColor): Square | null {
  const squares = chess.findPiece({ type: "k", color });
  return squares[0] ?? null;
}

export function getMaterialForSide(chess: Chess, side: SideColor): number {
  let total = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.type === "k") continue;
      const value = PIECE_VALUES[cell.type];
      total += cell.color === side ? value : -value;
    }
  }
  return total;
}

export function applyUciMove(chess: Chess, uci: string): Move | null {
  if (uci.length < 4) return null;
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promotion = uci.length > 4 ? (uci[4] as PieceSymbol) : undefined;
  try {
    return chess.move({ from, to, promotion });
  } catch {
    return null;
  }
}

export function moveToUci(move: { from: string; to: string; promotion?: string }): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function getLegalMovesUci(fen: string): string[] {
  const chess = new Chess(fen);
  return chess.moves({ verbose: true }).map(moveToUci);
}

export interface LineStep {
  plyOffset: number;
  uci: string;
  san: string;
  from: Square;
  to: Square;
  color: SideColor;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fenBefore: string;
  fenAfter: string;
}

export function playUciLine(
  startFen: string,
  pvUci: string[],
  maxPlies = 20
): LineStep[] {
  const chess = new Chess(startFen);
  const steps: LineStep[] = [];

  for (let i = 0; i < Math.min(pvUci.length, maxPlies); i++) {
    const uci = pvUci[i];
    const fenBefore = chess.fen();
    const move = applyUciMove(chess, uci);
    if (!move) break;
    steps.push({
      plyOffset: i + 1,
      uci,
      san: move.san,
      from: move.from,
      to: move.to,
      color: move.color,
      piece: move.piece,
      captured: move.captured,
      promotion: move.promotion,
      fenBefore,
      fenAfter: chess.fen(),
    });
  }

  return steps;
}

export function getAttackedSquaresByPiece(
  chess: Chess,
  square: Square
): Square[] {
  const piece = chess.get(square);
  if (!piece) return [];

  const [file, rank] = squareToCoords(square);
  const attacked: Square[] = [];

  if (piece.type === "p") {
    const dir = piece.color === "w" ? 1 : -1;
    for (const df of [-1, 1]) {
      const sq = coordsToSquare(file + df, rank + dir);
      if (sq) attacked.push(sq);
    }
    return attacked;
  }

  if (piece.type === "n") {
    for (const [df, dr] of KNIGHT_OFFSETS) {
      const sq = coordsToSquare(file + df, rank + dr);
      if (sq) attacked.push(sq);
    }
    return attacked;
  }

  if (piece.type === "k") {
    for (const [df, dr] of KING_OFFSETS) {
      const sq = coordsToSquare(file + df, rank + dr);
      if (sq) attacked.push(sq);
    }
    return attacked;
  }

  const dirs =
    piece.type === "r"
      ? ORTHOGONAL_DIRS
      : piece.type === "b"
      ? DIAGONAL_DIRS
      : [...ORTHOGONAL_DIRS, ...DIAGONAL_DIRS];

  for (const [df, dr] of dirs) {
    let f = file + df;
    let r = rank + dr;
    while (true) {
      const sq = coordsToSquare(f, r);
      if (!sq) break;
      attacked.push(sq);
      if (chess.get(sq)) break;
      f += df;
      r += dr;
    }
  }

  return attacked;
}

export function getSliderDirections(
  type: PieceSymbol
): readonly [number, number][] {
  if (type === "r") return ORTHOGONAL_DIRS;
  if (type === "b") return DIAGONAL_DIRS;
  if (type === "q") return [...ORTHOGONAL_DIRS, ...DIAGONAL_DIRS];
  return [];
}

export interface RayAlignment {
  slider: PieceRef;
  first: PieceRef;
  second: PieceRef;
  direction: readonly [number, number];
}

export function findSliderAlignmentsFrom(
  chess: Chess,
  sliderSquare: Square,
  targetColor: SideColor
): RayAlignment[] {
  const slider = getPieceAt(chess, sliderSquare);
  if (!slider) return [];
  const dirs = getSliderDirections(slider.type);
  if (dirs.length === 0) return [];

  const [file, rank] = squareToCoords(sliderSquare);
  const alignments: RayAlignment[] = [];

  for (const dir of dirs) {
    const [df, dr] = dir;
    let f = file + df;
    let r = rank + dr;
    let first: PieceRef | null = null;

    while (true) {
      const sq = coordsToSquare(f, r);
      if (!sq) break;
      const occ = getPieceAt(chess, sq);
      if (occ) {
        if (!first) {
          if (occ.color !== targetColor) break;
          first = occ;
        } else {
          if (occ.color === targetColor) {
            alignments.push({ slider, first, second: occ, direction: dir });
          }
          break;
        }
      }
      f += df;
      r += dr;
    }
  }

  return alignments;
}

export function getDefendersOfSquare(
  chess: Chess,
  square: Square,
  color: SideColor
): PieceRef[] {
  const squares = chess.attackers(square, color);
  const result: PieceRef[] = [];
  for (const sq of squares) {
    if (sq === square) continue;
    const p = getPieceAt(chess, sq);
    if (p && p.color === color) {
      result.push(p);
    }
  }
  return result;
}

export function getLowestAttackerValue(
  chess: Chess,
  square: Square,
  attackerColor: SideColor
): number | null {
  const attackers = getDefendersOfSquare(chess, square, attackerColor);
  if (attackers.length === 0) return null;
  return Math.min(...attackers.map((p) => pieceValue(p.type)));
}

export function estimateStaticCaptureGain(
  chess: Chess,
  targetSquare: Square,
  attackerColor: SideColor
): number {
  const victim = getPieceAt(chess, targetSquare);
  if (!victim || victim.color === attackerColor) return 0;

  const defendersColor = victim.color;
  const attackers = getDefendersOfSquare(chess, targetSquare, attackerColor)
    .map((p) => pieceValue(p.type))
    .sort((a, b) => a - b);
  const defenders = getDefendersOfSquare(chess, targetSquare, defendersColor)
    .map((p) => pieceValue(p.type))
    .sort((a, b) => a - b);

  if (attackers.length === 0) return 0;

  const gains: number[] = [pieceValue(victim.type)];
  let onSquare = attackers[0];
  let ai = 1;
  let di = 0;
  let side: "att" | "def" = "def";

  while (true) {
    if (side === "def") {
      if (di >= defenders.length) break;
      gains.push(onSquare - gains[gains.length - 1]);
      onSquare = defenders[di++];
      side = "att";
    } else {
      if (ai >= attackers.length) break;
      gains.push(onSquare - gains[gains.length - 1]);
      onSquare = attackers[ai++];
      side = "def";
    }
  }

  for (let i = gains.length - 1; i > 0; i--) {
    gains[i - 1] = -Math.max(-gains[i - 1], gains[i]);
  }

  return Math.max(0, gains[0]);
}

export function isSquareOnRayBetween(
  a: Square,
  b: Square,
  candidate: Square
): boolean {
  const [af, ar] = squareToCoords(a);
  const [bf, br] = squareToCoords(b);
  const [cf, cr] = squareToCoords(candidate);
  const df = Math.sign(bf - af);
  const dr = Math.sign(br - ar);

  const sameFile = af === bf && cf === af;
  const sameRank = ar === br && cr === ar;
  const sameDiag =
    Math.abs(bf - af) === Math.abs(br - ar) &&
    Math.abs(cf - af) === Math.abs(cr - ar) &&
    Math.sign(cf - af) === df &&
    Math.sign(cr - ar) === dr;

  if (!sameFile && !sameRank && !sameDiag) return false;
  if (candidate === a || candidate === b) return false;

  const minF = Math.min(af, bf);
  const maxF = Math.max(af, bf);
  const minR = Math.min(ar, br);
  const maxR = Math.max(ar, br);
  return cf >= minF && cf <= maxF && cr >= minR && cr <= maxR;
}
