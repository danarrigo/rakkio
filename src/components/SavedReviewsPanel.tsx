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
      <div className="px-5 py-6">
        <h2 className="text-sm font-medium">No saved reviews yet</h2>
        <p className="mt-1 text-[13px] text-muted">
          Finished reviews are saved in this browser automatically.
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
            className={`flex items-center gap-3 pr-5 ${isCurrent ? "bg-lifted" : ""}`}
          >
            <button
              type="button"
              aria-current={isCurrent ? "true" : undefined}
              onClick={() => onOpenReview(item)}
              className="group min-w-0 flex-1 py-3.5 pl-5 text-left -outline-offset-2"
            >
              <span className="flex items-baseline gap-2">
                <span className="truncate text-sm font-medium group-hover:text-gold">
                  {white} vs {black}
                </span>
                <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                  {result}
                </span>
              </span>
              {opening && (
                <span className="mt-1 block truncate text-xs text-muted">
                  <span className="font-mono">{opening.eco}</span> {opening.name}
                </span>
              )}
              <span className="mt-1 block text-xs text-muted tabular-nums">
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
              className="h-8 shrink-0 rounded border border-control px-2.5 text-xs text-muted transition-colors hover:border-danger hover:text-danger"
            >
              Delete
            </button>
          </li>
        );
      })}
    </ul>
  );
}
