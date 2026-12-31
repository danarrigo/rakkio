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
    <section aria-label="Top 3 engine lines" className="px-5 py-3">
      <div className="flex items-center justify-between text-[13px]">
        <h3 className="font-medium">
          Top 3 lines{activeMove ? " before this move" : ""}
        </h3>
        {candidateEval && candidateEval.depth > 0 && (
          <span className="text-xs text-muted">
            Depth{" "}
            <span className="font-mono tabular-nums">{candidateEval.depth}</span>
          </span>
        )}
      </div>

      <ol className="-mx-2 mt-1.5 min-h-[84px]">
        {lines.length === 0 && (
          <li className="px-2 py-1 text-[13px] text-muted">
            {isAnalyzing ? "Calculating lines" : "No engine lines for this position."}
          </li>
        )}
        {lines.slice(0, 3).map((line) => (
          <li
            key={line.multipv}
            className={`grid h-7 grid-cols-[1.5rem_3.25rem_minmax(0,1fr)_auto] items-center gap-1 rounded px-2 font-mono text-[13px] tabular-nums ${
              line.multipv === 1 ? "bg-lifted" : ""
            }`}
          >
            <span className="text-xs text-muted">#{line.multipv}</span>
            <span className="font-semibold">{formatScore(line.score)}</span>
            <span className="truncate text-muted" title={line.pvSan.join(" ")}>
              <span className="font-semibold text-ivory">{line.bestMoveSan}</span>{" "}
              {line.pvSan.slice(1, 8).join(" ")}
            </span>
            {activeMove?.uci === line.bestMoveUci && (
              <span className="flex items-center gap-1 pl-1 font-sans text-xs font-medium text-ivory">
                <svg
                  viewBox="0 0 24 24"
                  className="h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12l5 5 9-10" />
                </svg>
                Played
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
