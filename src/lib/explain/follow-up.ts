import { Chess, type Square } from "chess.js";
import type { MoveAnalysis } from "../types";
import { getPieceAt, oppositeColor, pieceName, sideName } from "./board-utils";
import type { PositionalDiff, RealGameFollowUp, TacticDetail } from "./types";

export function findRealGameFollowUp(params: {
  moves: MoveAnalysis[];
  mistakeIndex: number;
  refutationMoveUci: string | null;
  tactic?: TacticDetail;
  positional?: PositionalDiff;
}): RealGameFollowUp | undefined {
  const { moves, mistakeIndex, refutationMoveUci, tactic, positional } = params;
  const mistake = moves[mistakeIndex];
  if (!mistake) return undefined;

  const mover = mistake.color;
  const opp = oppositeColor(mover);
  const oppLabel = sideName(opp);

  const targetSquares = new Set<Square>();
  if (tactic?.victim) targetSquares.add(tactic.victim.square);
  if (tactic?.defendedSquare) targetSquares.add(tactic.defendedSquare);
  if (tactic?.pinnedPiece) targetSquares.add(tactic.pinnedPiece.square);
  if (tactic?.shieldedPiece) targetSquares.add(tactic.shieldedPiece.square);
  if (tactic?.targets) {
    for (const t of tactic.targets) {
      if (t.type !== "k") targetSquares.add(t.square);
    }
  }
  if (positional?.targetSquare) targetSquares.add(positional.targetSquare);

  const nextMove = moves[mistakeIndex + 1];
  if (nextMove && nextMove.color === opp && refutationMoveUci && nextMove.uci === refutationMoveUci) {
    const before = new Chess(nextMove.fenBefore);
    const captured = getPieceAt(before, nextMove.to as Square);
    if (captured && captured.color === mover) {
      return {
        ply: nextMove.ply,
        moveNumber: nextMove.moveNumber,
        color: opp,
        san: nextMove.san,
        immediate: true,
        targetSquare: nextMove.to as Square,
        capturedPiece: captured.name,
        sentence: `In the game, ${oppLabel} punished it right away on move ${nextMove.moveNumber} by taking the ${captured.name} on ${nextMove.to} (${nextMove.san}).`,
      };
    }

    return {
      ply: nextMove.ply,
      moveNumber: nextMove.moveNumber,
      color: opp,
      san: nextMove.san,
      immediate: true,
      targetSquare: nextMove.to as Square,
      sentence: `In the game, ${oppLabel} played the refutation ${nextMove.san} right away on move ${nextMove.moveNumber}.`,
    };
  }

  for (let i = mistakeIndex + 1; i < moves.length; i++) {
    const later = moves[i];
    if (later.color !== opp) continue;

    if (tactic?.kind === "mate_threat" && later.san.endsWith("#")) {
      return {
        ply: later.ply,
        moveNumber: later.moveNumber,
        color: opp,
        san: later.san,
        immediate: i === mistakeIndex + 1,
        targetSquare: later.to as Square,
        sentence: `Later on move ${later.moveNumber}, ${oppLabel} delivered checkmate with ${later.san}.`,
      };
    }

    const toSq = later.to as Square;
    if (targetSquares.has(toSq)) {
      const before = new Chess(later.fenBefore);
      const captured = getPieceAt(before, toSq);
      if (captured && captured.color === mover) {
        const pieceStr = pieceName(captured.type);
        return {
          ply: later.ply,
          moveNumber: later.moveNumber,
          color: opp,
          san: later.san,
          immediate: i === mistakeIndex + 1,
          targetSquare: toSq,
          capturedPiece: pieceStr,
          sentence: `Later on move ${later.moveNumber}, ${oppLabel} won the ${pieceStr} on ${toSq}.`,
        };
      }
    }

    if (
      positional?.theme === "passed_pawn_allowed" &&
      positional.targetFile &&
      later.from[0] === positional.targetFile &&
      later.to[0] === positional.targetFile
    ) {
      const before = new Chess(later.fenBefore);
      const movedPiece = getPieceAt(before, later.from as Square);
      if (movedPiece?.type === "p") {
        const promoted = later.san.includes("=");
        return {
          ply: later.ply,
          moveNumber: later.moveNumber,
          color: opp,
          san: later.san,
          immediate: i === mistakeIndex + 1,
          targetSquare: toSq,
          sentence: promoted
            ? `Later on move ${later.moveNumber}, ${oppLabel} promoted the passed ${positional.targetFile}-pawn (${later.san}).`
            : `Later on move ${later.moveNumber}, ${oppLabel} pushed the passed ${positional.targetFile}-pawn (${later.san}).`,
        };
      }
    }

    if (
      i > mistakeIndex + 1 &&
      i <= mistakeIndex + 12 &&
      refutationMoveUci &&
      later.uci === refutationMoveUci
    ) {
      return {
        ply: later.ply,
        moveNumber: later.moveNumber,
        color: opp,
        san: later.san,
        immediate: false,
        targetSquare: toSq,
        sentence: `Later on move ${later.moveNumber}, ${oppLabel} played ${later.san} to exploit the same threat.`,
      };
    }
  }

  return undefined;
}
