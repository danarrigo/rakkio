"use client";

import type { PositionEval } from "@/lib/types";
import { formatScore } from "@/lib/win-chance";

interface EvalBarProps {
  evaluation: PositionEval | null;
  flipped: boolean;
}

export function EvalBar({ evaluation, flipped }: EvalBarProps) {
  const winWhite = evaluation ? evaluation.winChanceWhite : 50;
  const clamped = Math.max(4, Math.min(96, winWhite));
  const label = evaluation ? formatScore(evaluation.score) : "0.0";
  const whiteAhead = winWhite >= 50;

  return (
    <div
      className="relative flex w-7 shrink-0 flex-col overflow-hidden rounded-md border border-[var(--border)] bg-[#262a31] select-none"
      aria-label={`Position evaluation ${label}`}
      title={`White win chance: ${winWhite.toFixed(1)}%`}
    >
      <div
        className="w-full transition-all duration-300 ease-out"
        style={{
          height: `${flipped ? clamped : 100 - clamped}%`,
          backgroundColor: flipped ? "#ece9e1" : "#262a31",
        }}
      />
      <div
        className="w-full flex-1 transition-all duration-300 ease-out"
        style={{
          backgroundColor: flipped ? "#262a31" : "#ece9e1",
        }}
      />
      <span
        className={`pointer-events-none absolute inset-x-0 text-center font-mono text-[10px] font-semibold tabular-nums leading-none ${
          whiteAhead
            ? flipped
              ? "top-1.5 text-[#17191d]"
              : "bottom-1.5 text-[#17191d]"
            : flipped
              ? "bottom-1.5 text-[#f1efe9]"
              : "top-1.5 text-[#f1efe9]"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
