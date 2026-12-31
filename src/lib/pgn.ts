import { Chess } from "chess.js";
import type { GameMetadata, GameReview, MoveAnalysis } from "./types";
import { matchOpeningBook } from "./openings";
import { computeReviewSummary } from "./win-chance";

export const STANDARD_START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const SAMPLE_PGN = `[Event "Opera Game"]
[Site "Paris FRA"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6
7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7
12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7
16. Qb8+ Nxb8 17. Rd8# 1-0`;

export interface ParsedGame {
  pgn: string;
  metadata: GameMetadata;
  startingFen: string;
  moves: MoveAnalysis[];
  bookPlies: number;
}

export function parsePgnGame(rawPgn: string): ParsedGame {
  const trimmed = rawPgn.trim();
  if (!trimmed) {
    throw new Error("Paste a PGN before starting a review.");
  }

  const loader = new Chess();
  try {
    loader.loadPgn(trimmed);
  } catch {
    throw new Error("Could not read that PGN. Check that the moves are valid standard notation.");
  }

  const verboseMoves = loader.history({ verbose: true });
  if (verboseMoves.length === 0) {
    throw new Error("That PGN has no moves. Paste a completed game with at least one move.");
  }

  const headers = loader.getHeaders();
  const startingFen = headers.FEN?.trim() || STANDARD_START_FEN;

  const isStandardStart = startingFen === STANDARD_START_FEN;
  const sanMoves = verboseMoves.map((m) => m.san);
  const bookMatch = isStandardStart
    ? matchOpeningBook(sanMoves)
    : { bookPlies: 0, opening: undefined, openingByPly: new Map() };

  const moves: MoveAnalysis[] = verboseMoves.map((move, index) => {
    const ply = index + 1;
    const uci = `${move.from}${move.to}${move.promotion ?? ""}`;
    return {
      ply,
      moveNumber: Math.floor(index / 2) + 1,
      color: move.color,
      san: move.san,
      uci,
      from: move.from,
      to: move.to,
      fenBefore: move.before,
      fenAfter: move.after,
      evalBefore: null,
      evalAfter: null,
      winChanceBefore: null,
      winChanceAfter: null,
      winChanceLost: null,
      label: null,
      opening: bookMatch.openingByPly.get(ply),
    };
  });

  const metadata: GameMetadata = {
    white: headers.White?.trim() || "White",
    black: headers.Black?.trim() || "Black",
    whiteElo: cleanHeader(headers.WhiteElo),
    blackElo: cleanHeader(headers.BlackElo),
    result: cleanHeader(headers.Result) || "*",
    date: cleanHeader(headers.Date),
    event: cleanHeader(headers.Event),
    opening: bookMatch.opening,
  };

  return {
    pgn: trimmed,
    metadata,
    startingFen,
    moves,
    bookPlies: bookMatch.bookPlies,
  };
}

export function createInitialReview(parsed: ParsedGame): GameReview {
  return {
    id: generateReviewId(parsed.pgn),
    pgn: parsed.pgn,
    metadata: parsed.metadata,
    startingFen: parsed.startingFen,
    startingEval: null,
    moves: parsed.moves,
    summary: computeReviewSummary(parsed.moves),
    analyzedAt: Date.now(),
    status: "analyzing",
  };
}

export function generateReviewId(pgn: string): string {
  let hash = 2166136261;
  const normalized = pgn.replace(/\r\n/g, "\n").trim();
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `game-${(hash >>> 0).toString(36)}`;
}

function cleanHeader(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "?" || trimmed === "????.??.??") return undefined;
  return trimmed;
}
