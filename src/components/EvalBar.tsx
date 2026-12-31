"use client";

import type { PositionEval, Score } from "@/lib/types";
import { formatScore } from "@/lib/win-chance";

interface EvalBarProps {
  evaluation: PositionEval | null;
  flipped: boolean;
}

function compactScore(score: Score): string {
  const unsigned = formatScore(score).replace(/^[+-]/, "");
  return unsigned.length > 3 && score.type === "cp"
    ? String(Math.round(Number(unsigned)))
    : unsigned;
}

export function EvalBar({ evaluation, flipped }: EvalBarProps) {
  const winWhite = evaluation ? evaluation.winChanceWhite : 50;
  const whiteShare = Math.max(4, Math.min(96, winWhite)) / 100;
  const whiteAhead = winWhite >= 50;
  const readoutAtBottom = whiteAhead !== flipped;

  return (
    <div
      role="img"
      className="relative w-[18px] shrink-0 overflow-hidden border-r border-black/10 bg-[#27272a] select-none"
      aria-label={
        evaluation
          ? `Position evaluation ${formatScore(evaluation.score)}`
          : "Position not evaluated yet"
      }
      title={`White win chance: ${winWhite.toFixed(1)}%`}
    >
      <div
        className={`absolute inset-0 bg-[#ffffff] transition-transform duration-300 ease-out ${
          flipped ? "origin-top" : "origin-bottom"
        }`}
        style={{ transform: `scaleY(${whiteShare})` }}
      />
      {evaluation && (
        <span
          className={`absolute inset-x-0 text-center font-mono text-[9px] leading-none font-semibold tracking-tighter tabular-nums ${
            readoutAtBottom ? "bottom-1.5" : "top-1.5"
          } ${whiteAhead ? "text-[#09090b]" : "text-[#ffffff]"}`}
        >
          {compactScore(evaluation.score)}
        </span>
      )}
    </div>
  );
}
