"use client";

import type { GameReview } from "@/lib/types";

interface SavedReviewsPanelProps {
  reviews: GameReview[];
  activeReviewId: string | null;
  onOpenReview: (review: GameReview) => void;
  onDeleteReview: (id: string) => void;
}

function describeMistakes({ summary }: GameReview): string | null {
  const blunders = summary.white.counts.blunder + summary.black.counts.blunder;
  const bad = summary.white.counts.bad + summary.black.counts.bad;
  const parts = [];
  if (blunders > 0) parts.push(`${blunders} blunder${blunders > 1 ? "s" : ""}`);
  if (bad > 0) parts.push(`${bad} bad`);
  return parts.length > 0 ? parts.join(", ") : null;
}

export function SavedReviewsPanel({
  reviews,
  activeReviewId,
  onOpenReview,
  onDeleteReview,
}: SavedReviewsPanelProps) {
  if (reviews.length === 0) {
    return (
      <div className="px-5 py-8">
        <h2 className="text-sm font-medium text-ivory">No saved reviews</h2>
        <p className="mt-1 text-xs text-muted">
          Completed reviews are saved automatically in this browser.
        </p>
      </div>
    );
  }

  return (
    <ul
      className="divide-y divide-seam lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
      aria-label="Saved reviews"
    >
      {reviews.map((item) => {
        const { white, black, result, opening } = item.metadata;
        const isCurrent = item.id === activeReviewId;
        const mistakes = describeMistakes(item);
        const moveCount = Math.ceil(item.moves.length / 2);
        const dateLabel = new Date(item.analyzedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <li
            key={item.id}
            className={`group flex items-center gap-3 pr-4 transition-colors hover:bg-lifted/60 ${
              isCurrent ? "bg-lifted" : ""
            }`}
          >
            <button
              type="button"
              aria-current={isCurrent ? "true" : undefined}
              onClick={() => onOpenReview(item)}
              className="min-w-0 flex-1 py-3.5 pl-5 text-left -outline-offset-2"
            >
              <span className="flex items-baseline gap-2">
                <span className="truncate text-[13px] font-medium text-ivory">
                  {white} vs {black}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-subtle tabular-nums">
                  {result}
                </span>
              </span>
              {opening && (
                <span className="mt-0.5 block truncate text-xs text-muted">
                  <span className="font-mono text-subtle">{opening.eco}</span>{" "}
                  {opening.name}
                </span>
              )}
              <span className="mt-1 block text-[11px] text-subtle tabular-nums">
                {moveCount} {moveCount === 1 ? "move" : "moves"}
                {mistakes && `, ${mistakes}`}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {dateLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onDeleteReview(item.id)}
              aria-label={`Delete review ${white} vs ${black}`}
              className="h-7 shrink-0 rounded-md px-2 text-xs text-subtle opacity-70 transition-all hover:bg-danger/10 hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
            >
              Delete
            </button>
          </li>
        );
      })}
    </ul>
  );
}
