"use client";

import type { MoveAnalysis, PositionEval } from "@/lib/types";
import { LABEL_META } from "@/lib/labels";
import { formatScore } from "@/lib/win-chance";

interface EngineLinesPanelProps {
  activePly: number;
  activeMove: MoveAnalysis | null;
  startingEval: PositionEval | null;
  isAnalyzing: boolean;
}

export function EngineLinesPanel({
  activePly,
  activeMove,
  startingEval,
  isAnalyzing,
}: EngineLinesPanelProps) {
  const meta = activeMove?.label ? LABEL_META[activeMove.label] : null;
  const candidateEval = activePly === 0 ? startingEval : activeMove?.evalBefore ?? null;
  const lines = candidateEval?.lines ?? [];

  return (
    <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5">
      {activePly === 0 || !activeMove ? (
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--fg)]">Starting position</h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Step forward with the arrow keys or click any move below.
            </p>
          </div>
          {startingEval && (
            <span className="font-mono text-sm font-semibold text-[var(--fg)] tabular-nums">
              {formatScore(startingEval.score)}
            </span>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-semibold text-[var(--fg)] tabular-nums">
                {activeMove.moveNumber}
                {activeMove.color === "w" ? "." : "..."} {activeMove.san}
              </span>
              {meta && (
                <span
                  className={`rounded border px-2 py-0.5 text-xs font-medium ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                >
                  {meta.display}
                </span>
              )}
            </div>
            {activeMove.evalAfter && (
              <span className="font-mono text-sm font-semibold text-[var(--fg)] tabular-nums">
                {formatScore(activeMove.evalAfter.score)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)] tabular-nums">
            {activeMove.winChanceBefore !== null && activeMove.winChanceAfter !== null ? (
              <span>
                Win chance: {activeMove.winChanceBefore.toFixed(1)}% &rarr;{" "}
                {activeMove.winChanceAfter.toFixed(1)}%
                {activeMove.winChanceLost !== null && activeMove.winChanceLost > 0 && (
                  <span className="ml-1 text-[var(--fg)]">
                    (-{activeMove.winChanceLost.toFixed(1)} pts)
                  </span>
                )}
              </span>
            ) : (
              <span>{isAnalyzing ? "Waiting for Stockfish..." : "Not yet evaluated"}</span>
            )}
            {activeMove.opening && (
              <span className="text-[#dfc19e]">
                {activeMove.opening.eco} {activeMove.opening.name}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 border-t border-[var(--border)] pt-3">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
          <span className="font-medium text-[var(--fg)]">
            Top 3 engine moves{activePly > 0 ? " before this move" : ""}
          </span>
          {candidateEval && candidateEval.depth > 0 && (
            <span className="font-mono tabular-nums">depth {candidateEval.depth}</span>
          )}
        </div>

        {lines.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            {isAnalyzing ? "Calculating top 3 lines..." : "No engine lines for this position."}
          </p>
        ) : (
          <ol className="space-y-1.5">
            {lines.slice(0, 3).map((line) => {
              const isPlayed = activeMove?.uci === line.bestMoveUci;
              return (
                <li
                  key={line.multipv}
                  className={`flex items-baseline gap-2 rounded border px-2.5 py-1.5 text-xs ${
                    isPlayed
                      ? "border-[#4ade80]/35 bg-[#4ade80]/10"
                      : "border-[var(--border)] bg-[#14171c]"
                  }`}
                >
                  <span className="w-4 shrink-0 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                    #{line.multipv}
                  </span>
                  <span className="w-12 shrink-0 font-mono font-semibold text-[var(--fg)] tabular-nums">
                    {formatScore(line.score)}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-mono text-[var(--fg)]">
                    <span className="font-semibold">{line.bestMoveSan}</span>
                    {line.pvSan.length > 1 && (
                      <span className="ml-1.5 text-[var(--muted)]">
                        {line.pvSan.slice(1, 8).join(" ")}
                      </span>
                    )}
                  </span>
                  {isPlayed && (
                    <span className="shrink-0 text-[10px] font-medium text-[#7eeea7]">
                      played
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
