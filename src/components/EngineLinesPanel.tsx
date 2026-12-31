"use client";

import type { MoveAnalysis, PositionEval, Score } from "@/lib/types";
import { formatScore } from "@/lib/win-chance";
import { Icon } from "./Icon";
import { LabelBadge } from "./LabelBadge";

interface EngineLinesPanelProps {
  activePly: number;
  activeMove: MoveAnalysis | null;
  startingEval: PositionEval | null;
  isAnalyzing: boolean;
}

function ScoreChip({ score }: { score: Score }) {
  return (
    <span
      className={`inline-block w-14 shrink-0 rounded border py-0.5 text-center font-mono text-[13px] font-semibold tabular-nums ${
        score.value < 0
          ? "border-espresso bg-espresso text-ivory"
          : "border-line-strong bg-ivory text-ink"
      }`}
    >
      {formatScore(score)}
    </span>
  );
}

export function EngineLinesPanel({
  activePly,
  activeMove,
  startingEval,
  isAnalyzing,
}: EngineLinesPanelProps) {
  const candidateEval = activePly === 0 ? startingEval : activeMove?.evalBefore ?? null;
  const positionEval = activeMove ? activeMove.evalAfter : startingEval;
  const lines = candidateEval?.lines ?? [];

  return (
    <section aria-label="Selected move and engine lines">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {activeMove ? (
            <h2 className="font-mono text-xl font-semibold tabular-nums">
              {activeMove.moveNumber}
              {activeMove.color === "w" ? "." : "..."} {activeMove.san}
            </h2>
          ) : (
            <h2 className="font-serif text-xl font-semibold">Starting position</h2>
          )}
          {activeMove?.label && <LabelBadge label={activeMove.label} size="md" />}
        </div>
        {positionEval && <ScoreChip score={positionEval.score} />}
      </div>

      <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted tabular-nums">
        {!activeMove ? (
          <span>Step through with the arrow keys, or pick any move below.</span>
        ) : activeMove.winChanceBefore !== null && activeMove.winChanceAfter !== null ? (
          <span>
            Win chance {activeMove.winChanceBefore.toFixed(1)}% &rarr;{" "}
            {activeMove.winChanceAfter.toFixed(1)}%
            {activeMove.winChanceLost !== null && activeMove.winChanceLost > 0 && (
              <span className="ml-1.5 font-medium text-ink">
                (&minus;{activeMove.winChanceLost.toFixed(1)} pts)
              </span>
            )}
          </span>
        ) : (
          <span>{isAnalyzing ? "Waiting for Stockfish…" : "Not yet evaluated"}</span>
        )}
        {activeMove?.opening && (
          <span>
            {activeMove.opening.eco} {activeMove.opening.name}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3 text-sm">
        <h3 className="font-semibold">
          Top 3 engine moves{activePly > 0 ? " before this move" : ""}
        </h3>
        {candidateEval && candidateEval.depth > 0 && (
          <span className="text-muted tabular-nums">Depth {candidateEval.depth}</span>
        )}
      </div>

      {lines.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          {isAnalyzing ? "Calculating top 3 lines…" : "No engine lines for this position."}
        </p>
      ) : (
        <ol className="mt-1.5 divide-y divide-line">
          {lines.slice(0, 3).map((line) => (
            <li key={line.multipv} className="flex items-center gap-3 py-1.5 text-sm">
              <ScoreChip score={line.score} />
              <span className="min-w-0 flex-1 truncate font-mono text-[13px]">
                <span className="font-bold">{line.bestMoveSan}</span>
                {line.pvSan.length > 1 && (
                  <span className="ml-2 text-muted">
                    {line.pvSan.slice(1, 8).join(" ")}
                  </span>
                )}
              </span>
              {activeMove?.uci === line.bestMoveUci && (
                <span className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#1b5230]">
                  <Icon name="check" className="h-3.5 w-3.5" />
                  Played
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
