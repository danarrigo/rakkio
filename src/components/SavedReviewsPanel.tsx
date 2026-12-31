"use client";

import type { GameReview } from "@/lib/types";
import { Icon } from "./Icon";

interface SavedReviewsPanelProps {
  reviews: GameReview[];
  activeReviewId: string | null;
  onOpenReview: (review: GameReview) => void;
  onDeleteReview: (id: string) => void;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function SavedReviewsPanel({
  reviews,
  activeReviewId,
  onOpenReview,
  onDeleteReview,
}: SavedReviewsPanelProps) {
  if (reviews.length === 0) {
    return (
      <div>
        <h2 className="font-serif text-2xl font-medium">No saved reviews yet</h2>
        <p className="mt-2 max-w-[48ch] leading-relaxed text-muted">
          Every review you finish is kept here, in this browser only, so you can come
          back to it later.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-serif text-2xl font-medium">Saved reviews</h2>
      <ul className="mt-3 divide-y divide-line border-t border-line" aria-label="Saved reviews">
        {reviews.map((item) => {
          const { white, black } = item.summary;
          const blunders = white.counts.blunder + black.counts.blunder;
          const bads = white.counts.bad + black.counts.bad;
          const details = [
            plural(Math.ceil(item.moves.length / 2), "move", "moves"),
            blunders > 0 && plural(blunders, "blunder", "blunders"),
            bads > 0 && `${bads} bad`,
            new Date(item.analyzedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          ].filter(Boolean);

          return (
            <li key={item.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenReview(item)}
                className="group min-w-0 flex-1 py-3.5 text-left"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold decoration-line-strong underline-offset-4 group-hover:underline">
                    {item.metadata.white} vs {item.metadata.black}
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {item.metadata.result}
                  </span>
                </span>
                {item.metadata.opening && (
                  <span className="mt-0.5 block text-sm text-walnut">
                    {item.metadata.opening.eco} {item.metadata.opening.name}
                  </span>
                )}
                <span className="mt-0.5 block text-sm text-muted tabular-nums">
                  {details.join(", ")}
                  {item.id === activeReviewId && (
                    <span className="font-medium text-ink"> (open now)</span>
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onDeleteReview(item.id)}
                aria-label={`Delete review ${item.metadata.white} vs ${item.metadata.black}`}
                title="Delete review"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
              >
                <Icon name="trash" className="h-[18px] w-[18px]" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
