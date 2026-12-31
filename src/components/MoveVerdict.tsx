import type { MoveAnalysis, OpeningInfo, PositionEval } from "@/lib/types";
import { LABEL_META } from "@/lib/labels";
import { formatScore, isBigMoment } from "@/lib/win-chance";
import { MoveSymbol } from "./MoveSymbol";

interface MoveVerdictProps {
  activeMove: MoveAnalysis | null;
  startingEval: PositionEval | null;
  gameOpening?: OpeningInfo;
  isAnalyzing: boolean;
}

export function MoveVerdict({
  activeMove,
  startingEval,
  gameOpening,
  isAnalyzing,
}: MoveVerdictProps) {
  const meta = activeMove?.label ? LABEL_META[activeMove.label] : null;
  const evaluation = activeMove ? activeMove.evalAfter : startingEval;
  const opening = activeMove?.opening ?? gameOpening;

  return (
    <section aria-label="Selected move" className="px-5 pt-4 pb-3">
      <div className="flex items-center gap-2.5">
        {activeMove?.label && (
          <MoveSymbol label={activeMove.label} size="md" decorative />
        )}
        {activeMove ? (
          <h2 className="font-mono text-lg font-semibold tracking-tight whitespace-nowrap text-ivory tabular-nums">
            {activeMove.moveNumber}
            {activeMove.color === "w" ? "." : "…"} {activeMove.san}
          </h2>
        ) : (
          <h2 className="text-[15px] font-semibold tracking-tight text-ivory">
            Starting position
          </h2>
        )}
        {meta && (
          <span className="text-xs font-medium" style={{ color: meta.color }}>
            {meta.display}
          </span>
        )}
        {evaluation && (
          <span className="ml-auto font-mono text-sm font-semibold text-ivory tabular-nums">
            {formatScore(evaluation.score)}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex min-h-4 items-center justify-between gap-3 text-xs text-muted">
        {activeMove &&
        activeMove.winChanceBefore !== null &&
        activeMove.winChanceAfter !== null ? (
          <span className="shrink-0 font-mono tabular-nums">
            {activeMove.winChanceBefore.toFixed(1)}% &rarr;{" "}
            {activeMove.winChanceAfter.toFixed(1)}%
            {activeMove.winChanceLost !== null && activeMove.winChanceLost > 0 && (
              <span
                className="ml-2"
                style={{
                  color: meta && isBigMoment(meta.label) ? meta.color : undefined,
                }}
              >
                -{activeMove.winChanceLost.toFixed(1)}
              </span>
            )}
          </span>
        ) : activeMove ? (
          <span>{isAnalyzing ? "Analyzing…" : "Pending"}</span>
        ) : opening ? (
          <span className="truncate text-subtle" title={`${opening.eco} ${opening.name}`}>
            <span className="font-mono text-muted">{opening.eco}</span> {opening.name}
          </span>
        ) : null}

        {activeMove && opening && (
          <span className="truncate text-subtle" title={`${opening.eco} ${opening.name}`}>
            {opening.eco} {opening.name}
          </span>
        )}
      </div>
    </section>
  );
}
