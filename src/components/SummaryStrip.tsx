"use client";

import { useState } from "react";
import type { GameReview, SideSummary } from "@/lib/types";
import { LABEL_META, LABEL_ORDER } from "@/lib/labels";
import { MoveSymbol } from "./MoveSymbol";

interface SummaryStripProps {
  review: GameReview;
}

function formatAccuracy({ accuracy }: SideSummary): string {
  return accuracy !== null ? `${accuracy.toFixed(1)}%` : "–";
}

export function SummaryStrip({ review }: SummaryStripProps) {
  const [open, setOpen] = useState(false);
  const { white, black } = review.summary;
  const bad = white.counts.bad + black.counts.bad;
  const blunders = white.counts.blunder + black.counts.blunder;

  return (
    <section aria-label="Game summary">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="summary-counts"
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-full items-center gap-3 px-5 text-xs text-muted -outline-offset-2 transition-colors hover:text-ivory"
      >
        <span className="tabular-nums">
          W <span className="font-mono text-ivory">{formatAccuracy(white)}</span>
        </span>
        <span className="text-subtle" aria-hidden="true">
          ·
        </span>
        <span className="tabular-nums">
          B <span className="font-mono text-ivory">{formatAccuracy(black)}</span>
        </span>
        <span className="ml-auto text-subtle">
          {bad} bad, {blunders} {blunders === 1 ? "blunder" : "blunders"}
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`h-3.5 w-3.5 text-subtle transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <table
          id="summary-counts"
          className="mx-5 mb-3 w-[calc(100%-2.5rem)] table-fixed text-center text-xs"
        >
          <thead>
            <tr>
              <td className="w-10" />
              {LABEL_ORDER.map((label) => (
                <th
                  key={label}
                  scope="col"
                  title={LABEL_META[label].display}
                  className="py-1.5"
                >
                  <div className="flex justify-center">
                    <MoveSymbol label={label} size="sm" />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                ["White", white],
                ["Black", black],
              ] as const
            ).map(([name, side]) => (
              <tr key={name}>
                <th scope="row" className="py-0.5 text-left font-normal text-muted">
                  {name}
                </th>
                {LABEL_ORDER.map((label) => (
                  <td key={label} className="font-mono tabular-nums">
                    {side.counts[label]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
