import { formatScore } from "../win-chance";
import { oppositeColor, sideName } from "./board-utils";
import type { ExplanationFacts, PieceRef } from "./types";

function formatPiece(piece: PieceRef): string {
  return `the ${piece.name} on ${piece.square}`;
}

function formatMoveLabel(facts: Pick<ExplanationFacts, "moveNumber" | "color" | "playedMoveSan">): string {
  return `${facts.moveNumber}${facts.color === "w" ? "." : "..."} ${facts.playedMoveSan}`;
}

function formatMaterialText(cp: number): string {
  if (cp >= 850) return "a queen";
  if (cp >= 460) return "a rook";
  if (cp >= 280) return "a piece";
  if (cp >= 165) return "the exchange";
  return "a pawn";
}

export function renderExplanationSentence(
  facts: Omit<ExplanationFacts, "sentence" | "followUpSentence">
): string {
  const moverName = sideName(facts.color);
  const oppName = sideName(oppositeColor(facts.color));
  const bestSan = facts.bestMoveSan;
  const refSan = facts.refutationMoveSan;
  const playedSan = facts.playedMoveSan;

  if (facts.tactic && facts.verified) {
    const t = facts.tactic;
    switch (t.kind) {
      case "mate_threat": {
        if (t.mateIn !== undefined) {
          return `Checkmate threat: ${playedSan} allows forced mate in ${t.mateIn} starting with ${t.refutationMoveSan}. ${bestSan} avoids it.`;
        }
        return `Checkmate threat: ${t.refutationMoveSan} threatens mate and forces decisive material loss. ${bestSan} was better.`;
      }

      case "fork": {
        const attackerName = t.attacker ? `the ${t.attacker.name}` : t.refutationMoveSan;
        const targets = t.targets ?? [];
        if (targets.length >= 2) {
          return `Fork: ${attackerName} (${t.refutationMoveSan}) attacks ${formatPiece(targets[0])} and ${formatPiece(targets[1])}. ${bestSan} avoids it.`;
        }
        return `Fork: ${t.refutationMoveSan} hits two targets at once and wins material. ${bestSan} avoids it.`;
      }

      case "pin": {
        if (t.pinnedPiece && t.shieldedPiece) {
          if (t.walkedIntoPin) {
            return `Pin: ${playedSan} puts ${formatPiece(t.pinnedPiece)} in a pin against ${formatPiece(t.shieldedPiece)}, exploited by ${t.refutationMoveSan}. ${bestSan} was better.`;
          }
          return `Pin: ${t.refutationMoveSan} pins ${formatPiece(t.pinnedPiece)} to ${formatPiece(t.shieldedPiece)}. ${bestSan} was better.`;
        }
        return `Pin: ${t.refutationMoveSan} pins a key piece and wins material. ${bestSan} was better.`;
      }

      case "skewer": {
        if (t.pinnedPiece && t.shieldedPiece) {
          return `Skewer: ${t.refutationMoveSan} attacks ${formatPiece(t.pinnedPiece)} and wins ${formatPiece(t.shieldedPiece)} behind it. ${bestSan} was better.`;
        }
        return `Skewer: ${t.refutationMoveSan} skewers through to win material. ${bestSan} was better.`;
      }

      case "lost_defender": {
        const victimText = t.victim ? formatPiece(t.victim) : `the piece on ${t.defendedSquare ?? "that square"}`;
        if (t.lostDefenderMode === "blocked" && t.lostDefender) {
          return `Lost defender: ${playedSan} blocks the ${t.lostDefender.name} on ${t.lostDefender.square} from defending ${victimText}, allowing ${t.refutationMoveSan}. ${bestSan} was better.`;
        }
        if (t.lostDefenderMode === "overloaded" && t.lostDefender) {
          return `Lost defender: ${playedSan} leaves the ${t.lostDefender.name} on ${t.lostDefender.square} overloaded, letting ${oppName} win ${victimText} after ${t.refutationMoveSan}. ${bestSan} was better.`;
        }
        return `Lost defender: ${playedSan} stops defending ${victimText}, allowing ${t.refutationMoveSan}. ${bestSan} kept it protected.`;
      }

      case "hanging_piece": {
        const victimText = t.victim ? formatPiece(t.victim) : "a piece";
        if (t.victim && t.victimMovedByPlayedMove) {
          const state = t.underDefended ? "under-defended" : "undefended";
          return `Hanging piece: ${playedSan} leaves the ${t.victim.name} ${state} on ${t.victim.square}, where ${oppName} takes it with ${t.refutationMoveSan}. ${bestSan} was better.`;
        }
        const state = t.underDefended ? "under-defended" : "hanging";
        return `Hanging piece: ${playedSan} leaves ${victimText} ${state} to ${t.refutationMoveSan}. ${bestSan} was better.`;
      }
    }
  }

  if (facts.positional && facts.verified) {
    const p = facts.positional;
    const afterRef = refSan ? `after ${refSan}` : "down the line";

    switch (p.theme) {
      case "material_loss": {
        const mat = formatMaterialText(p.materialDeltaCp);
        const startNote = p.earliestMoveSan ? ` (starting with ${p.earliestMoveSan})` : "";
        return `Material loss: ${afterRef}, ${moverName} ends up down ${mat} compared to ${bestSan}${startNote}.`;
      }

      case "passed_pawn_allowed": {
        const file = p.targetFile ?? "a";
        return `Passed pawn: ${playedSan} lets ${oppName} create a passed ${file}-pawn ${afterRef}. ${bestSan} kept it under control.`;
      }

      case "passed_pawn_missed": {
        const file = p.targetFile ?? "a";
        return `Missed passed pawn: ${bestSan} would have created a passed ${file}-pawn, while ${playedSan} gives up that edge.`;
      }

      case "king_safety": {
        const detail =
          p.detailText === "stuck in the center"
            ? "stuck in the center"
            : p.detailText
            ? `exposed ${p.detailText}`
            : "exposed";
        return `King safety: ${playedSan} leaves ${moverName}'s king ${detail} ${afterRef}. ${bestSan} kept the king safer.`;
      }

      case "trapped_or_passive_piece": {
        const pieceDesc = p.piece
          ? `the ${p.piece.name} on ${p.piece.square}`
          : "a key piece";
        return `Passive piece: after ${playedSan}, ${pieceDesc} gets boxed in with few safe squares compared to ${bestSan}.`;
      }

      case "pawn_structure": {
        const detail = p.detailText ?? "a weaker pawn structure";
        return `Pawn structure: ${playedSan} saddles ${moverName} with ${detail} ${afterRef}. ${bestSan} kept a cleaner structure.`;
      }
    }
  }

  const moveLabel = formatMoveLabel(facts);
  const lost = facts.winChanceLost.toFixed(1);
  const beforeScore = formatScore(facts.evalBefore);
  const afterScore = formatScore(facts.evalAfter);
  const refNote = refSan ? ` against ${refSan}` : "";
  return `${moveLabel} drops ${lost} win-chance points (${beforeScore} to ${afterScore})${refNote}. ${bestSan} was better.`;
}
