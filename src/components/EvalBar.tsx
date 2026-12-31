"use client";

import type { PositionEval } from "@/lib/types";
import { formatScore } from "@/lib/win-chance";

interface EvalBarProps {
  evaluation: PositionEval | null;
  flipped: boolean;
}

export function EvalBar({ evaluation, flipped }: EvalBarProps) {
  const winWhite = evaluation ? evaluation.winChanceWhite : 50;
  const clamped = Math.max(5, Math.min(95, winWhite));
  const label = evaluation ? formatScore(evaluation.score) : "0.0";
  const whiteAhead = winWhite >= 50;
  const labelAtTop = whiteAhead === flipped;

  return (
    <div
      role="img"
      className="relative w-8 shrink-0 overflow-hidden rounded-md border border-espresso bg-espresso select-none sm:w-9"
      aria-label={`Position evaluation ${label}`}
      title={`White win chance: ${winWhite.toFixed(1)}%`}
    >
      <div
        className={`absolute inset-x-0 bg-ivory transition-[height] duration-300 ease-out ${
          flipped ? "top-0" : "bottom-0"
        }`}
        style={{ height: `${clamped}%` }}
      />
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#b98b5a]" />
      <span
        className={`absolute inset-x-0 text-center font-mono text-[10px] font-bold leading-none tabular-nums sm:text-[11px] ${
          labelAtTop ? "top-2" : "bottom-2"
        } ${whiteAhead ? "text-ink" : "text-ivory"}`}
      >
        {label}
      </span>
    </div>
  );
}
