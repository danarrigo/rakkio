import type { MoveAnalysis, PositionEval } from "@/lib/types";
import { BADGE_INK, LABEL_META } from "@/lib/labels";
import { formatScore, isBigMoment } from "@/lib/win-chance";

interface MoveVerdictProps {
  activeMove: MoveAnalysis | null;
  startingEval: PositionEval | null;
  isAnalyzing: boolean;
}

export function MoveVerdict({
  activeMove,
  startingEval,
  isAnalyzing,
}: MoveVerdictProps) {
  const meta = activeMove?.label ? LABEL_META[activeMove.label] : null;
  const evaluation = activeMove ? activeMove.evalAfter : startingEval;

  return (
    <section aria-label="Selected move" className="px-5 py-3.5">
      <div className="flex h-8 items-center gap-3">
        {activeMove ? (
          <h2 className="font-mono text-2xl font-semibold whitespace-nowrap tabular-nums">
            {activeMove.moveNumber}
            {activeMove.color === "w" ? "." : "..."} {activeMove.san}
          </h2>
        ) : (
          <h2 className="text-lg font-semibold">Starting position</h2>
        )}
        {meta && (
          <span
            className="rounded px-2 py-1 text-xs leading-none font-semibold"
            style={{ backgroundColor: meta.color, color: BADGE_INK }}
          >
            {meta.display}
          </span>
        )}
        {evaluation && (
          <span className="ml-auto font-mono text-xl font-semibold text-gold tabular-nums">
            {formatScore(evaluation.score)}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex h-5 items-center justify-between gap-3 text-[13px] text-muted">
        {!activeMove ? (
          <span className="truncate">Step through with the arrow keys or pick a move.</span>
        ) : activeMove.winChanceBefore !== null && activeMove.winChanceAfter !== null ? (
          <span className="shrink-0">
            Win chance{" "}
            <span className="font-mono text-ivory tabular-nums">
              {activeMove.winChanceBefore.toFixed(1)}% →{" "}
              {activeMove.winChanceAfter.toFixed(1)}%
            </span>
            {activeMove.winChanceLost !== null && activeMove.winChanceLost > 0 && (
              <span
                className="ml-2 font-mono tabular-nums"
                style={{
                  color: meta && isBigMoment(meta.label) ? meta.color : undefined,
                }}
              >
                -{activeMove.winChanceLost.toFixed(1)} pts
              </span>
            )}
          </span>
        ) : (
          <span>{isAnalyzing ? "Waiting for Stockfish" : "Not evaluated"}</span>
        )}
        {activeMove?.opening && (
          <span className="truncate" title={activeMove.opening.name}>
            {activeMove.opening.name}
          </span>
        )}
      </div>
    </section>
  );
}
