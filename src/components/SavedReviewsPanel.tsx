"use client";

import type { GameReview } from "@/lib/types";

interface SavedReviewsPanelProps {
  reviews: GameReview[];
  activeReviewId: string | null;
  onOpenReview: (review: GameReview) => void;
  onDeleteReview: (id: string) => void;
}

export function SavedReviewsPanel({
  reviews,
  activeReviewId,
  onOpenReview,
  onDeleteReview,
}: SavedReviewsPanelProps) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[#14171c] p-6 text-center">
        <p className="text-sm font-medium text-[var(--fg)]">No saved reviews yet</p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Finished reviews are saved automatically in this browser&apos;s IndexedDB.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2" aria-label="Saved reviews">
      {reviews.map((item) => {
        const isCurrent = item.id === activeReviewId;
        const blunders =
          item.summary.white.counts.blunder + item.summary.black.counts.blunder;
        const bads = item.summary.white.counts.bad + item.summary.black.counts.bad;
        const dateLabel = new Date(item.analyzedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <li
            key={item.id}
            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
              isCurrent
                ? "border-[var(--accent)] bg-[var(--accent)]/10"
                : "border-[var(--border)] bg-[#14171c] hover:border-[#3b424f]"
            }`}
          >
            <button
              type="button"
              onClick={() => onOpenReview(item)}
              className="min-w-0 flex-1 text-left"
            >
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-[var(--fg)]">
                  {item.metadata.white} vs {item.metadata.black}
                </span>
                <span className="shrink-0 font-mono text-xs text-[var(--muted)] tabular-nums">
                  {item.metadata.result}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)] tabular-nums">
                <span>{Math.ceil(item.moves.length / 2)} moves</span>
                {item.metadata.opening && (
                  <span className="truncate text-[#dfc19e]">
                    {item.metadata.opening.eco} {item.metadata.opening.name}
                  </span>
                )}
                {(blunders > 0 || bads > 0) && (
                  <span>
                    {blunders > 0 ? `${blunders} blunder${blunders > 1 ? "s" : ""}` : ""}
                    {blunders > 0 && bads > 0 ? ", " : ""}
                    {bads > 0 ? `${bads} bad` : ""}
                  </span>
                )}
                <span>{dateLabel}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onDeleteReview(item.id)}
              aria-label={`Delete review ${item.metadata.white} vs ${item.metadata.black}`}
              className="shrink-0 rounded px-2 py-1 text-xs text-[var(--muted)] hover:bg-[#f87171]/15 hover:text-[#fca5a5]"
            >
              Delete
            </button>
          </li>
        );
      })}
    </ul>
  );
}
