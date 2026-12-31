"use client";

import type { GameReview } from "@/lib/types";
import { LABEL_META, LABEL_ORDER } from "@/lib/labels";

interface SummaryStripProps {
  review: GameReview;
}

export function SummaryStrip({ review }: SummaryStripProps) {
  const { white, black } = review.summary;
  const hasAnyLabel = LABEL_ORDER.some(
    (label) => white.counts[label] > 0 || black.counts[label] > 0
  );

  if (!hasAnyLabel) return null;

  return (
    <section
      aria-label="Game summary"
      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[var(--border)] pb-2 text-xs">
        <div className="min-w-0">
          <div className="truncate font-medium text-[var(--fg)]">{review.metadata.white}</div>
          <div className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
            {white.accuracy !== null ? `${white.accuracy.toFixed(1)}% accuracy` : "—"}
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-[var(--muted)] tabular-nums">
          {review.metadata.result}
        </span>
        <div className="min-w-0 text-right">
          <div className="truncate font-medium text-[var(--fg)]">{review.metadata.black}</div>
          <div className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
            {black.accuracy !== null ? `${black.accuracy.toFixed(1)}% accuracy` : "—"}
          </div>
        </div>
      </div>

      <div className="mt-2 space-y-1">
        {LABEL_ORDER.map((label) => {
          const wCount = white.counts[label];
          const bCount = black.counts[label];
          if (wCount === 0 && bCount === 0) return null;
          const meta = LABEL_META[label];
          return (
            <div
              key={label}
              className="grid grid-cols-[2.5rem_1fr_2.5rem] items-center text-xs tabular-nums"
            >
              <span className="font-mono font-medium text-[var(--fg)]">{wCount}</span>
              <span className={`text-center font-medium ${meta.textClass}`}>
                {meta.display}
              </span>
              <span className="text-right font-mono font-medium text-[var(--fg)]">
                {bCount}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
