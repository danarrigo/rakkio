"use client";

import type { ExplanationFacts, ExplanationPattern, LinePreview } from "@/lib/explain";
import type { MoveAnalysis } from "@/lib/types";
import { formatScore } from "@/lib/win-chance";

export interface ActiveLinePreview {
  kind: "refutation" | "best";
  step: number;
}

interface WhyPanelProps {
  activeMove: MoveAnalysis;
  bestLine: LinePreview;
  refutationLine: LinePreview;
  explanation: ExplanationFacts | null;
  loading: boolean;
  error: string | null;
  preview: ActiveLinePreview | null;
  onSelectPreview: (preview: ActiveLinePreview | null) => void;
  onJumpToPly: (ply: number) => void;
  onRetry: () => void;
  onClose: () => void;
}

const PATTERN_LABELS: Record<ExplanationPattern, string> = {
  hanging_piece: "Hanging piece",
  lost_defender: "Lost defender",
  fork: "Fork",
  pin: "Pin",
  skewer: "Skewer",
  mate_threat: "Mate threat",
  positional: "Positional",
  eval_swing: "Eval swing",
};

function formatLineMoves(
  movesSan: string[],
  startMoveNumber: number,
  startColor: "w" | "b"
): { label: string; san: string }[] {
  let moveNum = startMoveNumber;
  let color = startColor;
  return movesSan.map((san, idx) => {
    let prefix = "";
    if (color === "w") {
      prefix = `${moveNum}.`;
    } else if (idx === 0) {
      prefix = `${moveNum}…`;
    }
    const label = prefix ? `${prefix}${san}` : san;
    if (color === "b") {
      moveNum += 1;
      color = "w";
    } else {
      color = "b";
    }
    return { label, san };
  });
}

export function WhyPanel({
  activeMove,
  bestLine,
  refutationLine,
  explanation,
  loading,
  error,
  preview,
  onSelectPreview,
  onJumpToPly,
  onRetry,
  onClose,
}: WhyPanelProps) {
  const effectiveBest = explanation?.bestLine ?? bestLine;
  const effectiveRef = explanation?.refutationLine ?? refutationLine;

  const refStartColor = activeMove.color === "w" ? "b" : "w";
  const refStartMoveNumber =
    activeMove.color === "w" ? activeMove.moveNumber : activeMove.moveNumber + 1;

  const refTokens = formatLineMoves(
    effectiveRef.movesSan.slice(0, 10),
    refStartMoveNumber,
    refStartColor
  );
  const bestTokens = formatLineMoves(
    effectiveBest.movesSan.slice(0, 10),
    activeMove.moveNumber,
    activeMove.color
  );

  const previewLine =
    preview?.kind === "best"
      ? effectiveBest
      : preview?.kind === "refutation"
      ? effectiveRef
      : null;
  const previewMax = previewLine ? Math.min(previewLine.movesUci.length, 10) : 0;

  const moveLabel = `${activeMove.moveNumber}${activeMove.color === "w" ? "." : "…"} ${activeMove.san}`;

  return (
    <section
      aria-label="Move explanation"
      data-testid="why-panel"
      className="mx-5 mb-3.5 rounded-lg border border-seam bg-inset/60 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-muted">Why {activeMove.san}?</span>
          {explanation ? (
            <span
              data-testid="why-pattern"
              className="rounded bg-row px-1.5 py-0.5 text-[10px] font-medium text-ivory"
            >
              {PATTERN_LABELS[explanation.pattern]}
            </span>
          ) : loading ? (
            <span className="text-[10px] text-subtle">Verifying…</span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close explanation"
          className="rounded px-1.5 py-0.5 text-[11px] text-subtle transition-colors hover:bg-lifted hover:text-ivory"
        >
          Close
        </button>
      </div>

      <div className="mt-2">
        {explanation ? (
          <div className="space-y-1.5">
            <p
              data-testid="why-sentence"
              className="text-[12.5px] leading-relaxed text-ivory"
            >
              {explanation.sentence}
            </p>
            {explanation.followUp && explanation.followUpSentence && (
              <p className="text-xs leading-snug text-muted">
                {explanation.followUpSentence}{" "}
                <button
                  type="button"
                  onClick={() => onJumpToPly(explanation.followUp!.ply)}
                  className="font-mono text-[11px] font-medium text-ivory underline decoration-control underline-offset-2 hover:decoration-ivory"
                >
                  Go to move {explanation.followUp.moveNumber}
                </button>
              </p>
            )}
          </div>
        ) : loading ? (
          <p className="flex items-center gap-2 text-xs text-muted">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-ivory"
            />
            Checking tactical proof with Stockfish…
          </p>
        ) : error ? (
          <div className="flex items-center justify-between gap-2 text-xs text-danger">
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="shrink-0 rounded bg-panel px-2 py-0.5 text-[11px] font-medium text-ivory ring-1 ring-seam hover:bg-lifted"
            >
              Retry
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-2.5 space-y-1.5 border-t border-seam/80 pt-2.5">
        <LineRow
          title={`After ${activeMove.san}`}
          kind="refutation"
          score={formatScore(effectiveRef.score)}
          tokens={refTokens}
          preview={preview}
          onSelect={(step) => onSelectPreview({ kind: "refutation", step })}
        />
        <LineRow
          title="Best line"
          kind="best"
          score={formatScore(effectiveBest.score)}
          tokens={bestTokens}
          preview={preview}
          onSelect={(step) => onSelectPreview({ kind: "best", step })}
        />
      </div>

      {preview && previewLine && (
        <div
          data-testid="why-preview-bar"
          className="mt-2.5 flex items-center justify-between gap-2 rounded-md bg-panel px-2 py-1.5 text-[11px] ring-1 ring-seam"
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous preview move"
              disabled={preview.step <= 1}
              onClick={() =>
                onSelectPreview({
                  kind: preview.kind,
                  step: Math.max(1, preview.step - 1),
                })
              }
              className="flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-lifted hover:text-ivory disabled:opacity-30"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next preview move"
              disabled={preview.step >= previewMax}
              onClick={() =>
                onSelectPreview({
                  kind: preview.kind,
                  step: Math.min(previewMax, preview.step + 1),
                })
              }
              className="flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-lifted hover:text-ivory disabled:opacity-30"
            >
              ›
            </button>
            <span className="ml-1 font-mono text-[11px] text-muted tabular-nums">
              {preview.kind === "best" ? "Best" : "Refutation"} {preview.step}/{previewMax}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectPreview(null)}
            className="rounded px-1.5 py-0.5 font-medium text-ivory transition-colors hover:bg-lifted"
          >
            Back to {moveLabel}
          </button>
        </div>
      )}
    </section>
  );
}

function LineRow({
  title,
  kind,
  score,
  tokens,
  preview,
  onSelect,
}: {
  title: string;
  kind: "refutation" | "best";
  score: string;
  tokens: { label: string; san: string }[];
  preview: ActiveLinePreview | null;
  onSelect: (step: number) => void;
}) {
  return (
    <div className="rounded-md bg-panel px-2 py-1.5 ring-1 ring-black/[0.06]">
      <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
        <span className="font-medium text-muted">{title}</span>
        <span className="font-mono font-semibold text-ivory tabular-nums">{score}</span>
      </div>
      {tokens.length === 0 ? (
        <span className="font-mono text-[11px] text-subtle">No continuation</span>
      ) : (
        <div className="flex flex-wrap gap-1">
          {tokens.map((token, idx) => {
            const step = idx + 1;
            const isSelected = preview?.kind === kind && preview.step === step;
            return (
              <button
                key={`${kind}-${idx}-${token.san}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(step)}
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] leading-tight tabular-nums transition-colors ${
                  isSelected
                    ? "bg-accent font-semibold text-ink"
                    : idx === 0
                    ? "bg-lifted font-semibold text-ivory hover:bg-cell"
                    : "text-muted hover:bg-lifted hover:text-ivory"
                }`}
              >
                {token.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
