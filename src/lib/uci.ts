import { Chess } from "chess.js";
import type { EngineLine, PositionEval, Score, SideColor } from "./types";
import { scoreToWinChanceWhite } from "./win-chance";

export interface ParsedUciInfo {
  depth: number;
  multipv: number;
  score: Score;
  pvUci: string[];
}

export function parseUciInfoLine(line: string, sideToMove: SideColor): ParsedUciInfo | null {
  if (!line.startsWith("info ")) return null;
  if (line.includes(" upperbound") || line.includes(" lowerbound")) return null;

  const depthMatch = line.match(/\bdepth\s+(\d+)/);
  const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
  const pvIndex = line.indexOf(" pv ");

  if (!depthMatch || !scoreMatch || pvIndex === -1) return null;

  const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
  const depth = Number.parseInt(depthMatch[1], 10);
  const multipv = multipvMatch ? Number.parseInt(multipvMatch[1], 10) : 1;
  const rawType = scoreMatch[1] as "cp" | "mate";
  const rawValue = Number.parseInt(scoreMatch[2], 10);

  const pvUci = line
    .slice(pvIndex + 4)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (pvUci.length === 0) return null;

  const score = normalizeScoreToWhite({ type: rawType, value: rawValue }, sideToMove);

  return {
    depth,
    multipv,
    score,
    pvUci,
  };
}

export function normalizeScoreToWhite(score: Score, sideToMove: SideColor): Score {
  const multiplier = sideToMove === "w" ? 1 : -1;
  return {
    type: score.type,
    value: score.value * multiplier,
  };
}

export function uciLineToSan(fen: string, pvUci: string[], maxPlies = 12): string[] {
  const chess = new Chess(fen);
  const sanMoves: string[] = [];

  for (const uci of pvUci.slice(0, maxPlies)) {
    if (uci.length < 4) break;
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length > 4 ? uci[4] : undefined;
    try {
      const move = chess.move({ from, to, promotion });
      if (!move) break;
      sanMoves.push(move.san);
    } catch {
      break;
    }
  }

  return sanMoves;
}

export function buildPositionEval(
  fen: string,
  infoLinesByMultipv: Map<number, ParsedUciInfo>,
  maxLines = 3
): PositionEval | null {
  const sorted = Array.from(infoLinesByMultipv.values())
    .filter((entry) => entry.multipv >= 1 && entry.multipv <= maxLines)
    .sort((a, b) => a.multipv - b.multipv);

  if (sorted.length === 0) return null;

  const lines: EngineLine[] = sorted.map((entry) => {
    const pvSan = uciLineToSan(fen, entry.pvUci);
    return {
      multipv: entry.multipv,
      score: entry.score,
      bestMoveUci: entry.pvUci[0],
      bestMoveSan: pvSan[0] ?? entry.pvUci[0],
      pvUci: entry.pvUci,
      pvSan,
    };
  });

  const primary = lines[0];
  const depth = sorted[0].depth;

  return {
    depth,
    score: primary.score,
    winChanceWhite: scoreToWinChanceWhite(primary.score),
    lines,
  };
}

export function getSideToMoveFromFen(fen: string): SideColor {
  const parts = fen.trim().split(/\s+/);
  return parts[1] === "b" ? "b" : "w";
}
