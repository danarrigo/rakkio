import type { MoveAnalysis, PositionEval } from "@/lib/types";
import { formatScore } from "@/lib/win-chance";

interface EngineLinesPanelProps {
  activeMove: MoveAnalysis | null;
  startingEval: PositionEval | null;
  isAnalyzing: boolean;
}

export function EngineLinesPanel({
  activeMove,
  startingEval,
  isAnalyzing,
}: EngineLinesPanelProps) {
  const candidateEval = activeMove ? activeMove.evalBefore : startingEval;
  const lines = candidateEval?.lines ?? [];

  return (
    <section aria-label="Best engine lines" className="px-5 pb-4">
      <div className="mb-1.5 flex items-center justify-between text-[11px] text-subtle">
        <h3 className="font-medium text-muted">Best lines</h3>
        {candidateEval && candidateEval.depth > 0 && (
          <span className="font-mono tabular-nums">d{candidateEval.depth}</span>
        )}
      </div>

      <ol className="min-h-[84px] space-y-0.5">
        {lines.length === 0 && (
          <li className="py-1.5 text-xs text-subtle">
            {isAnalyzing ? "Calculating…" : "No engine lines"}
          </li>
        )}
        {lines.slice(0, 3).map((line) => (
          <li
            key={line.multipv}
            className={`grid h-7 grid-cols-[1.25rem_3rem_minmax(0,1fr)_auto] items-center gap-1.5 rounded-md px-2 font-mono text-xs tabular-nums ${
              line.multipv === 1 ? "bg-lifted ring-1 ring-black/[0.06]" : ""
            }`}
          >
            <span className="text-[11px] text-subtle">{line.multipv}</span>
            <span className="font-semibold text-ivory">{formatScore(line.score)}</span>
            <span className="truncate text-muted" title={line.pvSan.join(" ")}>
              <span className="font-semibold text-ivory">{line.bestMoveSan}</span>{" "}
              {line.pvSan.slice(1, 8).join(" ")}
            </span>
            {activeMove?.uci === line.bestMoveUci && (
              <span className="pl-1" title="Played">
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 text-[#157347]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12l5 5 9-10" />
                </svg>
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
