"use client";

import type { GameReview } from "@/lib/types";
import { LABEL_ORDER } from "@/lib/labels";
import { LabelBadge } from "./LabelBadge";

interface SummaryStripProps {
  review: GameReview;
}

export function SummaryStrip({ review }: SummaryStripProps) {
  const { white, black } = review.summary;
  const { opening, result } = review.metadata;
  const hasAnyLabel = LABEL_ORDER.some(
    (label) => white.counts[label] > 0 || black.counts[label] > 0
  );

  if (!hasAnyLabel) return null;

  const sides = [
    { key: "white", name: review.metadata.white, summary: white },
    { key: "black", name: review.metadata.black, summary: black },
  ];

  return (
    <section aria-label="Game summary">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-lg font-semibold leading-tight">Accuracy</h2>
        <span className="text-sm text-muted tabular-nums">
          {result === "*" ? "Unfinished" : result}
        </span>
      </div>
      {opening && (
        <p className="mt-0.5 text-sm text-muted md:hidden">
          {opening.eco} {opening.name}
        </p>
      )}

      <table className="mt-2 w-full table-fixed text-sm tabular-nums">
        <thead>
          <tr>
            <th scope="col" className="hidden w-36 sm:table-cell lg:hidden xl:table-cell">
              <span className="sr-only">Player</span>
            </th>
            {LABEL_ORDER.map((label) => (
              <th
                key={label}
                scope="col"
                className={`pb-1 text-center font-normal ${
                  label === "blunder" ? "w-[17%] xl:w-16" : ""
                }`}
              >
                <span className="-mx-1 inline-block">
                  <LabelBadge label={label} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {sides.map(({ key, name, summary }) => {
          const accuracy =
            summary.accuracy !== null ? `${summary.accuracy.toFixed(1)}%` : "—";
          return (
            <tbody key={key} className="border-t border-line">
              <tr className="sm:hidden lg:table-row xl:hidden">
                <th scope="rowgroup" colSpan={7} className="pt-2 text-left font-normal">
                  <span className="flex justify-between gap-3">
                    <span className="truncate font-medium">{name}</span>
                    <span className="font-semibold">{accuracy}</span>
                  </span>
                </th>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="hidden py-1.5 pr-3 text-left font-normal sm:table-cell lg:hidden xl:table-cell"
                >
                  <span className="block truncate text-[13px] text-muted" title={name}>
                    {name}
                  </span>
                  <span className="block text-base font-semibold leading-tight">
                    {accuracy}
                  </span>
                </th>
                {LABEL_ORDER.map((label) => (
                  <td
                    key={label}
                    className={`py-1.5 text-center ${
                      summary.counts[label] > 0 ? "font-semibold" : "text-muted"
                    }`}
                  >
                    {summary.counts[label]}
                  </td>
                ))}
              </tr>
            </tbody>
          );
        })}
      </table>
    </section>
  );
}
