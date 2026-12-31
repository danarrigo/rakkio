import { Chess, type Square } from "chess.js";
import type { MoveAnalysis, PositionEval, Score, SideColor } from "../types";
import {
  estimateStaticCaptureGain,
  findSliderAlignmentsFrom,
  getAllPieces,
  getAttackedSquaresByPiece,
  getDefendersOfSquare,
  getMaterialForSide,
  getPieceAt,
  isSquareOnRayBetween,
  moveToUci,
  oppositeColor,
  pieceValue,
  type LineStep,
} from "./board-utils";
import type { PieceRef, TacticDetail } from "./types";

export interface DetectTacticsInput {
  move: MoveAnalysis;
  evalBefore: PositionEval;
  evalAfter: PositionEval;
  refutationSteps: LineStep[];
  bestSteps: LineStep[];
}

export function isMateForSide(score: Score, side: SideColor): boolean {
  if (score.type !== "mate") return false;
  return side === "w" ? score.value > 0 : score.value < 0;
}

export function computeSettledMaterialForSide(
  startFen: string,
  steps: LineStep[],
  side: SideColor,
  maxPlies = 6
): number {
  const limited = steps.slice(0, maxPlies);
  if (limited.length === 0) {
    return getMaterialForSide(new Chess(startFen), side);
  }

  let settledIndex = limited.length - 1;
  for (let i = limited.length - 1; i >= 0; i--) {
    const step = limited[i];
    const next = limited[i + 1];
    if (next && next.captured && next.to === step.to) {
      continue;
    }
    if (step.color !== side || i === limited.length - 1) {
      settledIndex = i;
      break;
    }
  }

  return getMaterialForSide(new Chess(limited[settledIndex].fenAfter), side);
}

export function computeMaterialGainCp(
  move: MoveAnalysis,
  refutationSteps: LineStep[],
  bestSteps: LineStep[]
): number {
  const opp = oppositeColor(move.color);
  const baseOpp = getMaterialForSide(new Chess(move.fenBefore), opp);
  const refOpp = computeSettledMaterialForSide(move.fenAfter, refutationSteps, opp, 6);
  const bestOpp = computeSettledMaterialForSide(move.fenBefore, bestSteps, opp, 6);
  const vsBefore = refOpp - baseOpp;
  const vsBest = refOpp - bestOpp;
  return Math.max(vsBefore, vsBest);
}

function getCapturesOnSquareUci(fen: string, target: Square): string[] {
  const chess = new Chess(fen);
  return chess
    .moves({ verbose: true })
    .filter((m) => m.to === target && Boolean(m.captured))
    .map(moveToUci);
}

function hasImmediateMateThreat(fen: string, attacker: SideColor): boolean {
  const chess = new Chess(fen);
  if (chess.isGameOver()) return false;
  if (chess.turn() !== attacker) {
    if (chess.inCheck()) return false;
    try {
      chess.setTurn(attacker);
    } catch {
      return false;
    }
  }

  const moves = chess.moves({ verbose: true });
  for (const m of moves) {
    chess.move(m);
    const isMate = chess.isCheckmate();
    chess.undo();
    if (isMate) return true;
  }
  return false;
}

function detectMateThreat(input: DetectTacticsInput): TacticDetail | null {
  const { move, evalBefore, evalAfter, refutationSteps, bestSteps } = input;
  if (refutationSteps.length === 0) return null;

  const opp = oppositeColor(move.color);
  const r1 = refutationSteps[0];

  if (isMateForSide(evalAfter.score, opp)) {
    const alreadyMate = isMateForSide(evalBefore.score, opp);
    const mateIn = Math.abs(evalAfter.score.value);
    const prevMateIn = alreadyMate ? Math.abs(evalBefore.score.value) : Infinity;

    if (!alreadyMate || mateIn + 2 <= prevMateIn) {
      return {
        kind: "mate_threat",
        refutationMoveUci: r1.uci,
        refutationMoveSan: r1.san,
        excludedMovesUci: [r1.uci],
        mateIn,
        materialGainCp: 10000,
        winningSequenceSan: refutationSteps.slice(0, Math.min(6, mateIn * 2)).map((s) => s.san),
      };
    }
  }

  const mateStepIdx = refutationSteps.findIndex(
    (s) => s.color === opp && s.san.endsWith("#")
  );
  if (mateStepIdx !== -1 && !isMateForSide(evalBefore.score, opp)) {
    const mateIn = Math.ceil((mateStepIdx + 1) / 2);
    return {
      kind: "mate_threat",
      refutationMoveUci: r1.uci,
      refutationMoveSan: r1.san,
      excludedMovesUci: [r1.uci],
      mateIn,
      materialGainCp: 10000,
      winningSequenceSan: refutationSteps.slice(0, mateStepIdx + 1).map((s) => s.san),
    };
  }

  const materialGainCp = computeMaterialGainCp(move, refutationSteps, bestSteps);
  if (materialGainCp >= 300 && hasImmediateMateThreat(r1.fenAfter, opp)) {
    return {
      kind: "mate_threat",
      refutationMoveUci: r1.uci,
      refutationMoveSan: r1.san,
      excludedMovesUci: [r1.uci],
      materialGainCp,
      winningSequenceSan: refutationSteps.slice(0, 6).map((s) => s.san),
    };
  }

  return null;
}

function detectFork(input: DetectTacticsInput): TacticDetail | null {
  const { move, refutationSteps, bestSteps } = input;
  if (refutationSteps.length < 1) return null;

  const mover = move.color;
  const opp = oppositeColor(mover);
  const materialGainCp = computeMaterialGainCp(move, refutationSteps, bestSteps);
  if (materialGainCp < 100) return null;

  const candidateIndices = [0];
  if (
    refutationSteps.length >= 3 &&
    refutationSteps[2].color === opp &&
    (refutationSteps[0].captured || refutationSteps[0].san.includes("+"))
  ) {
    candidateIndices.push(2);
  }

  for (const idx of candidateIndices) {
    const step = refutationSteps[idx];
    if (step.color !== opp) continue;

    const chessAfter = new Chess(step.fenAfter);
    const attacker = getPieceAt(chessAfter, step.to);
    if (!attacker || attacker.color !== opp) continue;

    const nextReply = refutationSteps[idx + 1];
    if (
      nextReply &&
      nextReply.to === step.to &&
      nextReply.captured === attacker.type
    ) {
      const afterRecapture = refutationSteps[idx + 2];
      if (!afterRecapture || afterRecapture.to !== step.to) {
        continue;
      }
    }

    const attackedSquares = getAttackedSquaresByPiece(chessAfter, step.to);
    const targets: PieceRef[] = [];

    for (const sq of attackedSquares) {
      const target = getPieceAt(chessAfter, sq);
      if (!target || target.color !== mover) continue;

      const isKing = target.type === "k";
      const defenders = getDefendersOfSquare(chessAfter, sq, mover);
      const isUndefended = defenders.length === 0;
      const higherValue = pieceValue(target.type) > pieceValue(attacker.type);
      const seeGain = isKing ? 10000 : estimateStaticCaptureGain(chessAfter, sq, opp);

      if (
        isKing ||
        (pieceValue(target.type) >= 300 && (higherValue || isUndefended || seeGain >= 100)) ||
        (target.type === "p" && isUndefended)
      ) {
        targets.push(target);
      }
    }

    if (targets.length < 2) continue;

    const followUpMoves = refutationSteps.slice(idx + 1, idx + 6);
    const targetSquares = new Set(targets.map((t) => t.square));
    const wonTargetLater = followUpMoves.some(
      (s) => s.color === opp && Boolean(s.captured) && targetSquares.has(s.to)
    );

    const materialBeforeStep = getMaterialForSide(new Chess(step.fenBefore), opp);
    const materialAfterStep = getMaterialForSide(chessAfter, opp);
    const settledAfterStep = computeSettledMaterialForSide(
      step.fenAfter,
      followUpMoves,
      opp,
      5
    );
    const gainedAfterFork = settledAfterStep - materialAfterStep;

    if (!wonTargetLater && (step.captured || gainedAfterFork < 100)) {
      continue;
    }

    if (settledAfterStep - materialBeforeStep < 100 && materialGainCp < 100) {
      continue;
    }

    targets.sort((a, b) => pieceValue(b.type) - pieceValue(a.type));

    return {
      kind: "fork",
      refutationMoveUci: refutationSteps[0].uci,
      refutationMoveSan: refutationSteps[0].san,
      excludedMovesUci: [refutationSteps[0].uci],
      attacker,
      targets: targets.slice(0, 3),
      materialGainCp,
      winningSequenceSan: refutationSteps.slice(0, Math.min(6, idx + 4)).map((s) => s.san),
    };
  }

  return null;
}

function detectPinOrSkewer(input: DetectTacticsInput): TacticDetail | null {
  const { move, refutationSteps, bestSteps } = input;
  if (refutationSteps.length < 1) return null;

  const mover = move.color;
  const opp = oppositeColor(mover);
  const materialGainCp = computeMaterialGainCp(move, refutationSteps, bestSteps);
  if (materialGainCp < 100) return null;

  const candidateIndices = [0];
  if (
    refutationSteps.length >= 3 &&
    refutationSteps[2].color === opp &&
    (refutationSteps[0].captured || refutationSteps[0].san.includes("+"))
  ) {
    candidateIndices.push(2);
  }

  for (const idx of candidateIndices) {
    const step = refutationSteps[idx];
    if (step.color !== opp) continue;
    const chessAfter = new Chess(step.fenAfter);
    const slider = getPieceAt(chessAfter, step.to);
    if (!slider || (slider.type !== "b" && slider.type !== "r" && slider.type !== "q")) {
      continue;
    }

    const alignments = findSliderAlignmentsFrom(chessAfter, step.to, mover);
    const followUp = refutationSteps.slice(idx + 1, idx + 7);
    const materialAfterStep = getMaterialForSide(chessAfter, opp);
    const settledAfterStep = computeSettledMaterialForSide(step.fenAfter, followUp, opp, 6);

    for (const align of alignments) {
      const { first, second } = align;
      const isSkewer =
        first.type === "k" ||
        (pieceValue(first.type) > pieceValue(second.type) &&
          (pieceValue(second.type) >= 300 ||
            (second.type === "p" &&
              getDefendersOfSquare(chessAfter, second.square, mover).length === 0)));

      if (isSkewer) {
        const firstMoved = followUp.some(
          (s) => s.color === mover && s.from === first.square
        );
        const secondCaptured = followUp.some(
          (s) => s.color === opp && Boolean(s.captured) && s.to === second.square
        );

        if (firstMoved && secondCaptured) {
          return {
            kind: "skewer",
            refutationMoveUci: refutationSteps[0].uci,
            refutationMoveSan: refutationSteps[0].san,
            excludedMovesUci: [refutationSteps[0].uci],
            attacker: slider,
            pinnedPiece: first,
            shieldedPiece: second,
            materialGainCp,
            winningSequenceSan: refutationSteps.slice(0, Math.min(6, idx + 4)).map((s) => s.san),
          };
        }
      }
    }

    for (const align of alignments) {
      const { first, second } = align;
      const isPin =
        second.type === "k" ||
        (pieceValue(second.type) > pieceValue(first.type) &&
          pieceValue(second.type) >= 500 &&
          first.type !== "k");

      if (!isPin) continue;

      const capturedPinnedOrShielded = followUp.some(
        (s) =>
          s.color === opp &&
          Boolean(s.captured) &&
          (s.to === first.square || s.to === second.square)
      );
      const nonHighCaptureStep = !step.captured || step.captured === "p";
      const gainedAfterPin = settledAfterStep - materialAfterStep >= 100;

      if (capturedPinnedOrShielded || (nonHighCaptureStep && gainedAfterPin)) {
        return {
          kind: "pin",
          refutationMoveUci: refutationSteps[0].uci,
          refutationMoveSan: refutationSteps[0].san,
          excludedMovesUci: [refutationSteps[0].uci],
          attacker: slider,
          pinnedPiece: first,
          shieldedPiece: second,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, Math.min(6, idx + 4)).map((s) => s.san),
        };
      }
    }
  }

  const chessBefore = new Chess(move.fenBefore);
  const chessAfterMove = new Chess(move.fenAfter);
  const oppSlidersAfter = getAllPieces(chessAfterMove, opp).filter(
    (p) => p.type === "b" || p.type === "r" || p.type === "q"
  );
  const r1 = refutationSteps[0];

  for (const slider of oppSlidersAfter) {
    const alignmentsAfter = findSliderAlignmentsFrom(chessAfterMove, slider.square, mover);
    const alignmentsBefore = findSliderAlignmentsFrom(chessBefore, slider.square, mover);

    for (const align of alignmentsAfter) {
      const { first, second } = align;
      const isPin =
        second.type === "k" ||
        (pieceValue(second.type) > pieceValue(first.type) &&
          pieceValue(second.type) >= 500 &&
          first.type !== "k");
      if (!isPin) continue;

      const existedBefore = alignmentsBefore.some(
        (b) => b.first.square === first.square && b.second.square === second.square
      );
      if (existedBefore) continue;

      const exploitsPin =
        (Boolean(r1.captured) && r1.to === first.square) ||
        refutationSteps
          .slice(0, 5)
          .some(
            (s) =>
              s.color === opp &&
              Boolean(s.captured) &&
              (s.to === first.square || s.to === second.square)
          );

      if (exploitsPin) {
        return {
          kind: "pin",
          refutationMoveUci: r1.uci,
          refutationMoveSan: r1.san,
          excludedMovesUci: [r1.uci],
          attacker: slider,
          pinnedPiece: first,
          shieldedPiece: second,
          walkedIntoPin: true,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, 5).map((s) => s.san),
        };
      }
    }
  }

  return null;
}

function detectLostDefender(input: DetectTacticsInput): TacticDetail | null {
  const { move, refutationSteps, bestSteps } = input;
  if (refutationSteps.length === 0) return null;

  const mover = move.color;
  const opp = oppositeColor(mover);
  const materialGainCp = computeMaterialGainCp(move, refutationSteps, bestSteps);
  if (materialGainCp < 100) return null;

  const chessBefore = new Chess(move.fenBefore);
  const chessAfter = new Chess(move.fenAfter);
  const r1 = refutationSteps[0];

  if (r1.captured && r1.to !== (move.to as Square)) {
    const targetSq = r1.to;
    const victim = getPieceAt(chessAfter, targetSq);
    if (victim && victim.color === mover) {
      const defendersBefore = getDefendersOfSquare(chessBefore, targetSq, mover);
      const defendersAfter = getDefendersOfSquare(chessAfter, targetSq, mover);
      const movedPieceBefore = getPieceAt(chessBefore, move.from as Square);

      const wasMovedPieceDefending = defendersBefore.some(
        (d) => d.square === (move.from as Square)
      );
      const stillDefendingFromDest = defendersAfter.some(
        (d) => d.square === (move.to as Square)
      );

      if (
        wasMovedPieceDefending &&
        !stillDefendingFromDest &&
        movedPieceBefore &&
        defendersAfter.length < defendersBefore.length
      ) {
        const excludedMovesUci = getCapturesOnSquareUci(move.fenAfter, targetSq);
        return {
          kind: "lost_defender",
          refutationMoveUci: r1.uci,
          refutationMoveSan: r1.san,
          excludedMovesUci: excludedMovesUci.length > 0 ? excludedMovesUci : [r1.uci],
          lostDefender: movedPieceBefore,
          lostDefenderMode: "removed",
          victim,
          defendedSquare: targetSq,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, 5).map((s) => s.san),
        };
      }

      const blockedSlider = defendersBefore.find(
        (d) =>
          (d.type === "b" || d.type === "r" || d.type === "q") &&
          d.square !== (move.from as Square) &&
          !defendersAfter.some((da) => da.square === d.square) &&
          isSquareOnRayBetween(d.square, targetSq, move.to as Square)
      );

      if (blockedSlider) {
        const excludedMovesUci = getCapturesOnSquareUci(move.fenAfter, targetSq);
        return {
          kind: "lost_defender",
          refutationMoveUci: r1.uci,
          refutationMoveSan: r1.san,
          excludedMovesUci: excludedMovesUci.length > 0 ? excludedMovesUci : [r1.uci],
          lostDefender: blockedSlider,
          lostDefenderMode: "blocked",
          victim,
          defendedSquare: targetSq,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, 5).map((s) => s.san),
        };
      }
    }
  }

  if (refutationSteps.length >= 3) {
    const r2 = refutationSteps[1];
    const r3 = refutationSteps[2];
    if (r1.color === opp && r2.color === mover && r3.color === opp && r3.captured) {
      const chessBeforeR2 = new Chess(r2.fenBefore);
      const chessBeforeR3 = new Chess(r3.fenBefore);
      const victim2 = getPieceAt(chessBeforeR3, r3.to);
      const defendersBeforeR2 = getDefendersOfSquare(chessBeforeR2, r3.to, mover);
      const defendersAfterR2 = getDefendersOfSquare(chessBeforeR3, r3.to, mover);
      const overloadedPiece = getPieceAt(chessBeforeR2, r2.from);

      if (
        victim2 &&
        victim2.color === mover &&
        overloadedPiece &&
        r2.from !== r3.to &&
        r2.to !== r3.to &&
        defendersBeforeR2.some((d) => d.square === r2.from) &&
        !defendersAfterR2.some((d) => d.square === r2.to) &&
        defendersAfterR2.length < defendersBeforeR2.length
      ) {
        return {
          kind: "lost_defender",
          refutationMoveUci: r1.uci,
          refutationMoveSan: r1.san,
          excludedMovesUci: [r1.uci],
          lostDefender: overloadedPiece,
          lostDefenderMode: "overloaded",
          victim: victim2,
          defendedSquare: r3.to,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, 5).map((s) => s.san),
        };
      }
    }
  }

  return null;
}

function detectHangingPiece(input: DetectTacticsInput): TacticDetail | null {
  const { move, refutationSteps, bestSteps } = input;
  if (refutationSteps.length === 0) return null;

  const mover = move.color;
  const opp = oppositeColor(mover);
  const materialGainCp = computeMaterialGainCp(move, refutationSteps, bestSteps);
  if (materialGainCp < 100) return null;

  const chessAfter = new Chess(move.fenAfter);
  const r1 = refutationSteps[0];

  if (r1.captured) {
    const targetSq = r1.to;
    const victim = getPieceAt(chessAfter, targetSq);
    const attacker = getPieceAt(chessAfter, r1.from);
    if (victim && victim.color === mover && attacker) {
      const defenders = getDefendersOfSquare(chessAfter, targetSq, mover);
      const isUndefended = defenders.length === 0;
      const seeGain = estimateStaticCaptureGain(chessAfter, targetSq, opp);
      const lowerValueAttacker = pieceValue(attacker.type) < pieceValue(victim.type);
      const isUnderDefended = !isUndefended && (seeGain >= 100 || lowerValueAttacker);

      if (isUndefended || isUnderDefended) {
        const excludedMovesUci = getCapturesOnSquareUci(move.fenAfter, targetSq);
        return {
          kind: "hanging_piece",
          refutationMoveUci: r1.uci,
          refutationMoveSan: r1.san,
          excludedMovesUci: excludedMovesUci.length > 0 ? excludedMovesUci : [r1.uci],
          attacker,
          victim,
          victimMovedByPlayedMove: targetSq === (move.to as Square),
          underDefended: isUnderDefended,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, 5).map((s) => s.san),
        };
      }
    }
  }

  if (
    refutationSteps.length >= 3 &&
    refutationSteps[2].color === opp &&
    refutationSteps[2].captured &&
    (r1.san.includes("+") || Boolean(r1.captured))
  ) {
    const r3 = refutationSteps[2];
    const chessBeforeR3 = new Chess(r3.fenBefore);
    const victim = getPieceAt(chessBeforeR3, r3.to);
    const attacker = getPieceAt(chessBeforeR3, r3.from);
    if (victim && victim.color === mover && attacker) {
      const defenders = getDefendersOfSquare(chessBeforeR3, r3.to, mover);
      if (defenders.length === 0) {
        return {
          kind: "hanging_piece",
          refutationMoveUci: r1.uci,
          refutationMoveSan: r1.san,
          excludedMovesUci: [r1.uci],
          attacker,
          victim,
          victimMovedByPlayedMove: r3.to === (move.to as Square),
          underDefended: false,
          materialGainCp,
          winningSequenceSan: refutationSteps.slice(0, 5).map((s) => s.san),
        };
      }
    }
  }

  return null;
}

export function detectTacticCandidates(input: DetectTacticsInput): TacticDetail[] {
  const candidates: TacticDetail[] = [];

  const mate = detectMateThreat(input);
  if (mate) candidates.push(mate);

  const fork = detectFork(input);
  if (fork) candidates.push(fork);

  const pinOrSkewer = detectPinOrSkewer(input);
  if (pinOrSkewer) candidates.push(pinOrSkewer);

  const lostDefender = detectLostDefender(input);
  if (lostDefender) candidates.push(lostDefender);

  const hanging = detectHangingPiece(input);
  if (hanging) candidates.push(hanging);

  return candidates;
}
