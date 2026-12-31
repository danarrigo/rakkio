import { Chess, type Square } from "chess.js";
import type { EngineAnalyzer } from "../stockfish-client";
import type { MoveAnalysis, SideColor } from "../types";
import {
  applyUciMove,
  coordsToSquare,
  getAllPieces,
  getDefendersOfSquare,
  getKingSquare,
  getLowestAttackerValue,
  getMaterialForSide,
  oppositeColor,
  pieceValue,
  playUciLine,
  squareToCoords,
  type LineStep,
} from "./board-utils";
import type { PieceRef, PositionalDiff } from "./types";

const FILES = "abcdefgh";

export interface RolloutOptions {
  targetPlies?: number;
  depth?: number;
  movetimeMs?: number;
  signal?: AbortSignal;
}

export async function extendLineToHorizon(params: {
  startFen: string;
  initialPvUci: string[];
  engine: EngineAnalyzer;
  options?: RolloutOptions;
}): Promise<LineStep[]> {
  const targetPlies = params.options?.targetPlies ?? 20;
  const depth = params.options?.depth ?? 10;
  const movetimeMs = params.options?.movetimeMs ?? 200;
  const signal = params.options?.signal;

  const uciLine = params.initialPvUci.slice(0, targetPlies);
  let steps = playUciLine(params.startFen, uciLine, targetPlies);

  let extensions = 0;
  const maxExtensions = 3;

  while (steps.length < targetPlies && extensions < maxExtensions) {
    if (signal?.aborted) {
      throw new DOMException("Analysis cancelled", "AbortError");
    }

    const leafFen = steps.length > 0 ? steps[steps.length - 1].fenAfter : params.startFen;
    const chess = new Chess(leafFen);
    if (chess.isGameOver()) break;

    const extEval = await params.engine.analyzePosition(leafFen, {
      depth,
      movetimeMs,
      multiPv: 1,
      signal,
    });
    extensions += 1;

    const extPv = extEval?.lines[0]?.pvUci ?? [];
    if (extPv.length === 0) break;

    const prevLen = steps.length;
    for (const uci of extPv) {
      if (uciLine.length >= targetPlies) break;
      uciLine.push(uci);
    }
    steps = playUciLine(params.startFen, uciLine, targetPlies);
    if (steps.length === prevLen) break;
  }

  return steps;
}

interface PassedPawnInfo {
  square: Square;
  file: string;
  rank: number;
  advancement: number;
}

interface PawnStructureInfo {
  isolated: Square[];
  doubledFiles: string[];
  backward: Square[];
  weaknessScore: number;
}

interface KingSafetyInfo {
  kingSquare: Square | null;
  missingShieldPawns: number;
  openKingFiles: string[];
  kingZoneAttackers: number;
  uncastledInCenter: boolean;
  dangerScore: number;
}

interface PassivePieceInfo {
  piece: PieceRef;
  safeMoves: number;
}

interface BoardSnapshot {
  material: number;
  oppPassedPawns: PassedPawnInfo[];
  ownPassedPawns: PassedPawnInfo[];
  kingSafety: KingSafetyInfo;
  pawnStructure: PawnStructureInfo;
  passivePieces: PassivePieceInfo[];
  totalMobility: number;
}

function findPassedPawns(chess: Chess, color: SideColor): PassedPawnInfo[] {
  const opp = oppositeColor(color);
  const ownPawns = getAllPieces(chess, color).filter((p) => p.type === "p");
  const oppPawns = getAllPieces(chess, opp)
    .filter((p) => p.type === "p")
    .map((p) => squareToCoords(p.square));

  const passed: PassedPawnInfo[] = [];

  for (const pawn of ownPawns) {
    const [file, rank] = squareToCoords(pawn.square);
    const blocked = oppPawns.some(([of, or]) => {
      if (Math.abs(of - file) > 1) return false;
      return color === "w" ? or > rank : or < rank;
    });
    if (!blocked) {
      const advancement = color === "w" ? rank : 7 - rank;
      passed.push({
        square: pawn.square,
        file: FILES[file],
        rank: rank + 1,
        advancement,
      });
    }
  }

  return passed.sort((a, b) => b.advancement - a.advancement);
}

function analyzePawnStructure(chess: Chess, color: SideColor): PawnStructureInfo {
  const opp = oppositeColor(color);
  const ownPawns = getAllPieces(chess, color).filter((p) => p.type === "p");
  const byFile = new Map<number, number[]>();

  for (const pawn of ownPawns) {
    const [f, r] = squareToCoords(pawn.square);
    const list = byFile.get(f) ?? [];
    list.push(r);
    byFile.set(f, list);
  }

  const isolated: Square[] = [];
  const doubledFiles: string[] = [];
  const backward: Square[] = [];

  for (const [f, ranks] of byFile.entries()) {
    if (ranks.length >= 2) {
      doubledFiles.push(FILES[f]);
    }
    const hasLeft = byFile.has(f - 1);
    const hasRight = byFile.has(f + 1);
    if (!hasLeft && !hasRight) {
      for (const r of ranks) {
        const sq = coordsToSquare(f, r);
        if (sq) isolated.push(sq);
      }
      continue;
    }

    const dir = color === "w" ? 1 : -1;
    for (const r of ranks) {
      const stepSq = coordsToSquare(f, r + dir);
      if (!stepSq) continue;
      const adjacentBehind = [f - 1, f + 1].some((af) => {
        const adjRanks = byFile.get(af);
        if (!adjRanks) return false;
        return adjRanks.some((ar) => (color === "w" ? ar <= r : ar >= r));
      });
      if (adjacentBehind) continue;

      const oppPawnAttacksStep = [f - 1, f + 1].some((af) => {
        const attackerSq = coordsToSquare(af, r + 2 * dir);
        if (!attackerSq) return false;
        const p = chess.get(attackerSq);
        return p?.color === opp && p.type === "p";
      });
      if (oppPawnAttacksStep) {
        const sq = coordsToSquare(f, r);
        if (sq) backward.push(sq);
      }
    }
  }

  const weaknessScore =
    isolated.length * 2 + doubledFiles.length * 2 + backward.length * 1.5;

  return { isolated, doubledFiles, backward, weaknessScore };
}

function analyzeKingSafety(chess: Chess, color: SideColor): KingSafetyInfo {
  const opp = oppositeColor(color);
  const kingSq = getKingSquare(chess, color);
  if (!kingSq) {
    return {
      kingSquare: null,
      missingShieldPawns: 0,
      openKingFiles: [],
      kingZoneAttackers: 0,
      uncastledInCenter: false,
      dangerScore: 0,
    };
  }

  const [kf, kr] = squareToCoords(kingSq);
  const ownPawns = getAllPieces(chess, color)
    .filter((p) => p.type === "p")
    .map((p) => squareToCoords(p.square));
  const oppHeavies = getAllPieces(chess, opp).filter(
    (p) => p.type === "q" || p.type === "r"
  );
  const hasOppQueen = oppHeavies.some((p) => p.type === "q");

  const shieldDir = color === "w" ? 1 : -1;
  let missingShieldPawns = 0;
  const openKingFiles: string[] = [];

  for (let df = -1; df <= 1; df++) {
    const f = kf + df;
    if (f < 0 || f > 7) continue;
    const hasPawnOnFile = ownPawns.some(([pf]) => pf === f);
    if (!hasPawnOnFile) {
      openKingFiles.push(FILES[f]);
    }
    const hasShield = ownPawns.some(
      ([pf, pr]) =>
        pf === f && (pr === kr + shieldDir || pr === kr + 2 * shieldDir)
    );
    if (!hasShield && (color === "w" ? kr <= 2 : kr >= 5)) {
      missingShieldPawns += 1;
    }
  }

  const attackerSquares = new Set<Square>();
  for (let df = -1; df <= 1; df++) {
    for (let dr = -1; dr <= 1; dr++) {
      const sq = coordsToSquare(kf + df, kr + dr);
      if (!sq) continue;
      for (const attSq of chess.attackers(sq, opp)) {
        attackerSquares.add(attSq);
      }
    }
  }
  const kingZoneAttackers = attackerSquares.size;

  const homeRank = color === "w" ? 0 : 7;
  const castling = chess.getCastlingRights(color);
  const uncastledInCenter =
    hasOppQueen &&
    kf >= 3 &&
    kf <= 5 &&
    (kr === homeRank || kr === homeRank + shieldDir) &&
    !castling.k &&
    !castling.q;

  const heavyOnOpenKingFile = oppHeavies.some((p) => {
    const [pf] = squareToCoords(p.square);
    return openKingFiles.includes(FILES[pf]);
  });

  const dangerScore =
    missingShieldPawns * (hasOppQueen ? 1.5 : 0.8) +
    openKingFiles.length * (heavyOnOpenKingFile ? 2.2 : 1.0) +
    kingZoneAttackers * 1.4 +
    (uncastledInCenter ? 2.5 : 0);

  return {
    kingSquare: kingSq,
    missingShieldPawns,
    openKingFiles,
    kingZoneAttackers,
    uncastledInCenter,
    dangerScore,
  };
}

function analyzePieceMobility(
  chess: Chess,
  color: SideColor
): { passivePieces: PassivePieceInfo[]; totalMobility: number } {
  const opp = oppositeColor(color);
  const probe = new Chess(chess.fen());
  if (probe.turn() !== color) {
    if (probe.inCheck()) {
      return { passivePieces: [], totalMobility: 0 };
    }
    try {
      probe.setTurn(color);
    } catch {
      return { passivePieces: [], totalMobility: 0 };
    }
  }

  const legalMoves = probe.moves({ verbose: true });
  const movesByFrom = new Map<Square, typeof legalMoves>();
  for (const m of legalMoves) {
    const list = movesByFrom.get(m.from) ?? [];
    list.push(m);
    movesByFrom.set(m.from, list);
  }

  const pieces = getAllPieces(probe, color).filter(
    (p) => p.type !== "p" && p.type !== "k"
  );
  const passivePieces: PassivePieceInfo[] = [];
  let totalMobility = 0;

  for (const piece of pieces) {
    const moves = movesByFrom.get(piece.square) ?? [];
    let safeMoves = 0;
    for (const m of moves) {
      const lowestAttacker = getLowestAttackerValue(probe, m.to, opp);
      if (lowestAttacker === null) {
        safeMoves += 1;
      } else if (lowestAttacker >= pieceValue(piece.type)) {
        const defenders = getDefendersOfSquare(probe, m.to, color).filter(
          (d) => d.square !== piece.square
        );
        if (defenders.length > 0 || m.captured) {
          safeMoves += 1;
        }
      } else if (m.captured && pieceValue(m.captured) >= pieceValue(piece.type)) {
        safeMoves += 1;
      }
    }
    totalMobility += safeMoves;
    passivePieces.push({ piece, safeMoves });
  }

  passivePieces.sort((a, b) => a.safeMoves - b.safeMoves);
  return { passivePieces, totalMobility };
}

function takeSnapshot(fen: string, mover: SideColor): BoardSnapshot {
  const chess = new Chess(fen);
  const opp = oppositeColor(mover);
  const { passivePieces, totalMobility } = analyzePieceMobility(chess, mover);
  return {
    material: getMaterialForSide(chess, mover),
    oppPassedPawns: findPassedPawns(chess, opp),
    ownPassedPawns: findPassedPawns(chess, mover),
    kingSafety: analyzeKingSafety(chess, mover),
    pawnStructure: analyzePawnStructure(chess, mover),
    passivePieces,
    totalMobility,
  };
}

function pickQuietHorizonIndex(steps: LineStep[]): number {
  if (steps.length === 0) return -1;
  const start = steps.length - 1;
  const floor = Math.max(0, steps.length - 5);
  for (let i = start; i >= floor; i--) {
    const curr = steps[i];
    const next = steps[i + 1];
    if (next && next.captured && next.to === curr.to) continue;
    if (!curr.captured) return i;
  }
  return start;
}

export async function analyzePositionalMistake(params: {
  move: MoveAnalysis;
  initialRefutationPvUci: string[];
  initialBestPvUci: string[];
  engine: EngineAnalyzer;
  options?: RolloutOptions;
}): Promise<{
  diff: PositionalDiff | null;
  playedSteps: LineStep[];
  bestSteps: LineStep[];
}> {
  const { move, initialRefutationPvUci, initialBestPvUci, engine, options } = params;
  const targetPlies = options?.targetPlies ?? 20;

  const playedSteps = await extendLineToHorizon({
    startFen: move.fenAfter,
    initialPvUci: initialRefutationPvUci,
    engine,
    options: { ...options, targetPlies },
  });

  const bestSteps = await extendLineToHorizon({
    startFen: move.fenBefore,
    initialPvUci: initialBestPvUci,
    engine,
    options: { ...options, targetPlies },
  });

  const diff = compareFuturesAndWalkBack({
    move,
    playedSteps,
    bestSteps,
  });

  return { diff, playedSteps, bestSteps };
}

export function compareFuturesAndWalkBack(params: {
  move: MoveAnalysis;
  playedSteps: LineStep[];
  bestSteps: LineStep[];
}): PositionalDiff | null {
  const { move, playedSteps, bestSteps } = params;
  if (playedSteps.length === 0) return null;

  const mover = move.color;
  const playedHorizonIdx = pickQuietHorizonIndex(playedSteps);
  const bestHorizonIdx = pickQuietHorizonIndex(bestSteps);

  const playedHorizonFen = playedSteps[playedHorizonIdx].fenAfter;
  const bestHorizonFen =
    bestHorizonIdx >= 0 ? bestSteps[bestHorizonIdx].fenAfter : move.fenBefore;

  const baseSnap = takeSnapshot(move.fenBefore, mover);
  const playedSnap = takeSnapshot(playedHorizonFen, mover);
  const bestSnap = takeSnapshot(bestHorizonFen, mover);
  const horizonPlies = playedHorizonIdx + 1;

  const playedSnapshots = playedSteps
    .slice(0, playedHorizonIdx + 1)
    .map((s) => takeSnapshot(s.fenAfter, mover));

  const materialDeltaCp = bestSnap.material - playedSnap.material;
  const materialLossFromStart = baseSnap.material - playedSnap.material;

  if (materialDeltaCp >= 100 && (materialLossFromStart >= 100 || materialDeltaCp >= 150)) {
    let earliestIdx = playedHorizonIdx;
    for (let i = 0; i <= playedHorizonIdx; i++) {
      const lostByNow = baseSnap.material - playedSnapshots[i].material;
      const remainsLost = playedSnapshots
        .slice(i)
        .every((snap) => baseSnap.material - snap.material >= 90);
      if (lostByNow >= 90 && remainsLost) {
        earliestIdx = i;
        break;
      }
    }

    const earliestStep = playedSteps[earliestIdx];
    return {
      theme: "material_loss",
      horizonPlies,
      earliestPlyOffset: earliestStep.plyOffset,
      earliestMoveSan: earliestStep.san,
      materialDeltaCp,
      targetSquare: earliestStep.captured ? earliestStep.to : undefined,
      metrics: {
        playedMaterialCp: playedSnap.material,
        bestMaterialCp: bestSnap.material,
        materialDeltaCp,
      },
    };
  }

  const bestOppPassedFiles = new Set(bestSnap.oppPassedPawns.map((p) => p.file));
  const oppGainedPassedCount =
    playedSnap.oppPassedPawns.length > bestSnap.oppPassedPawns.length;
  const newOppPassed = oppGainedPassedCount
    ? playedSnap.oppPassedPawns.find(
        (p) => !bestOppPassedFiles.has(p.file) && p.advancement >= 2
      )
    : undefined;
  const moreAdvancedOppPassed =
    !newOppPassed
      ? playedSnap.oppPassedPawns.find((p) => {
          const matching = bestSnap.oppPassedPawns.find((bp) => bp.file === p.file);
          return matching && p.advancement >= matching.advancement + 2;
        })
      : undefined;

  const oppPassedTarget = newOppPassed ?? moreAdvancedOppPassed;
  if (oppPassedTarget) {
    let earliestIdx = playedHorizonIdx;
    for (let i = 0; i <= playedHorizonIdx; i++) {
      if (playedSnapshots[i].oppPassedPawns.some((p) => p.file === oppPassedTarget.file)) {
        earliestIdx = i;
        break;
      }
    }
    const earliestStep = playedSteps[earliestIdx];
    return {
      theme: "passed_pawn_allowed",
      horizonPlies,
      earliestPlyOffset: earliestStep.plyOffset,
      earliestMoveSan: earliestStep.san,
      materialDeltaCp,
      targetSquare: oppPassedTarget.square,
      targetFile: oppPassedTarget.file,
      metrics: {
        passedFile: oppPassedTarget.file,
        passedSquare: oppPassedTarget.square,
        advancement: oppPassedTarget.advancement,
      },
    };
  }

  const playedOwnPassedFiles = new Set(playedSnap.ownPassedPawns.map((p) => p.file));
  const ownCreatedMorePassed =
    bestSnap.ownPassedPawns.length > playedSnap.ownPassedPawns.length &&
    bestSnap.ownPassedPawns.length > baseSnap.ownPassedPawns.length;
  const missedOwnPassed = ownCreatedMorePassed
    ? bestSnap.ownPassedPawns.find(
        (p) => !playedOwnPassedFiles.has(p.file) && p.advancement >= 2
      )
    : undefined;
  if (missedOwnPassed) {
    return {
      theme: "passed_pawn_missed",
      horizonPlies,
      earliestPlyOffset: 1,
      earliestMoveSan: playedSteps[0]?.san ?? null,
      materialDeltaCp,
      targetSquare: missedOwnPassed.square,
      targetFile: missedOwnPassed.file,
      metrics: {
        missedFile: missedOwnPassed.file,
        missedSquare: missedOwnPassed.square,
      },
    };
  }

  const kingDangerDelta =
    playedSnap.kingSafety.dangerScore - bestSnap.kingSafety.dangerScore;
  const kingDangerVsStart =
    playedSnap.kingSafety.dangerScore - baseSnap.kingSafety.dangerScore;

  if (kingDangerDelta >= 2.2 && (kingDangerVsStart >= 1.5 || playedSnap.kingSafety.dangerScore >= 4.5)) {
    let earliestIdx = playedHorizonIdx;
    const threshold = Math.max(
      baseSnap.kingSafety.dangerScore + 1.4,
      bestSnap.kingSafety.dangerScore + 1.8
    );
    for (let i = 0; i <= playedHorizonIdx; i++) {
      if (playedSnapshots[i].kingSafety.dangerScore >= threshold) {
        earliestIdx = i;
        break;
      }
    }
    const earliestStep = playedSteps[earliestIdx];
    const details: string[] = [];
    if (playedSnap.kingSafety.uncastledInCenter && !bestSnap.kingSafety.uncastledInCenter) {
      details.push("stuck in the center");
    } else if (
      playedSnap.kingSafety.openKingFiles.length > bestSnap.kingSafety.openKingFiles.length
    ) {
      const openFile = playedSnap.kingSafety.openKingFiles.find(
        (f) => !bestSnap.kingSafety.openKingFiles.includes(f)
      );
      if (openFile) details.push(`along the open ${openFile}-file`);
    } else if (
      playedSnap.kingSafety.missingShieldPawns > bestSnap.kingSafety.missingShieldPawns
    ) {
      details.push("with a broken pawn shield");
    }

    return {
      theme: "king_safety",
      horizonPlies,
      earliestPlyOffset: earliestStep.plyOffset,
      earliestMoveSan: earliestStep.san,
      materialDeltaCp,
      targetSquare: playedSnap.kingSafety.kingSquare ?? undefined,
      detailText: details[0],
      metrics: {
        playedDanger: round1(playedSnap.kingSafety.dangerScore),
        bestDanger: round1(bestSnap.kingSafety.dangerScore),
        openFiles: playedSnap.kingSafety.openKingFiles.join(","),
        kingAttackers: playedSnap.kingSafety.kingZoneAttackers,
      },
    };
  }

  const trappedCandidate = playedSnap.passivePieces.find((pp) => {
    if (pp.safeMoves > 2) return false;
    const sameTypeBest = bestSnap.passivePieces.filter(
      (bp) => bp.piece.type === pp.piece.type
    );
    const bestMobility =
      sameTypeBest.length > 0
        ? Math.max(...sameTypeBest.map((bp) => bp.safeMoves))
        : 0;
    return bestMobility >= pp.safeMoves + 3;
  });

  if (trappedCandidate) {
    let earliestIdx = playedHorizonIdx;
    for (let i = 0; i <= playedHorizonIdx; i++) {
      const found = playedSnapshots[i].passivePieces.find(
        (pp) =>
          pp.piece.type === trappedCandidate.piece.type &&
          pp.safeMoves <= trappedCandidate.safeMoves
      );
      if (found) {
        earliestIdx = i;
        break;
      }
    }
    const earliestStep = playedSteps[earliestIdx];
    return {
      theme: "trapped_or_passive_piece",
      horizonPlies,
      earliestPlyOffset: earliestStep.plyOffset,
      earliestMoveSan: earliestStep.san,
      materialDeltaCp,
      piece: trappedCandidate.piece,
      targetSquare: trappedCandidate.piece.square,
      metrics: {
        safeMoves: trappedCandidate.safeMoves,
        playedMobility: playedSnap.totalMobility,
        bestMobility: bestSnap.totalMobility,
      },
    };
  }

  const structureDelta =
    playedSnap.pawnStructure.weaknessScore - bestSnap.pawnStructure.weaknessScore;
  if (structureDelta >= 2.0) {
    let earliestIdx = playedHorizonIdx;
    const threshold = bestSnap.pawnStructure.weaknessScore + 1.8;
    for (let i = 0; i <= playedHorizonIdx; i++) {
      if (playedSnapshots[i].pawnStructure.weaknessScore >= threshold) {
        earliestIdx = i;
        break;
      }
    }
    const earliestStep = playedSteps[earliestIdx];

    const newDoubled = playedSnap.pawnStructure.doubledFiles.find(
      (f) => !bestSnap.pawnStructure.doubledFiles.includes(f)
    );
    const newIsolated = playedSnap.pawnStructure.isolated.find(
      (sq) => !bestSnap.pawnStructure.isolated.includes(sq)
    );
    const newBackward = playedSnap.pawnStructure.backward.find(
      (sq) => !bestSnap.pawnStructure.backward.includes(sq)
    );

    let detailText = "a weaker pawn structure";
    let targetSquare: Square | undefined;
    let targetFile: string | undefined;

    if (newDoubled) {
      detailText = `doubled pawns on the ${newDoubled}-file`;
      targetFile = newDoubled;
    } else if (newIsolated) {
      detailText = `an isolated pawn on ${newIsolated}`;
      targetSquare = newIsolated;
      targetFile = newIsolated[0];
    } else if (newBackward) {
      detailText = `a backward pawn on ${newBackward}`;
      targetSquare = newBackward;
      targetFile = newBackward[0];
    }

    return {
      theme: "pawn_structure",
      horizonPlies,
      earliestPlyOffset: earliestStep.plyOffset,
      earliestMoveSan: earliestStep.san,
      materialDeltaCp,
      targetSquare,
      targetFile,
      detailText,
      metrics: {
        playedWeakness: round1(playedSnap.pawnStructure.weaknessScore),
        bestWeakness: round1(bestSnap.pawnStructure.weaknessScore),
      },
    };
  }

  return null;
}

export function previewFenAtStep(
  startFen: string,
  movesUci: string[],
  stepCount: number
): { fen: string; from?: Square; to?: Square } {
  const chess = new Chess(startFen);
  let lastFrom: Square | undefined;
  let lastTo: Square | undefined;

  for (let i = 0; i < Math.min(stepCount, movesUci.length); i++) {
    const moved = applyUciMove(chess, movesUci[i]);
    if (!moved) break;
    lastFrom = moved.from;
    lastTo = moved.to;
  }

  return { fen: chess.fen(), from: lastFrom, to: lastTo };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
