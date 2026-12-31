"use client";

import { useEffect, useRef } from "react";
import type { MoveAnalysis } from "@/lib/types";
import { LABEL_META } from "@/lib/labels";

interface MoveListProps {
  moves: MoveAnalysis[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}

interface MovePair {
  moveNumber: number;
  white?: MoveAnalysis;
  black?: MoveAnalysis;
}

export function MoveList({ moves, activePly, onSelectPly }: MoveListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const active = activeRef.current;
    if (activePly === 0 || !active) {
      container.scrollTop = 0;
      return;
    }
    const box = container.getBoundingClientRect();
    const cell = active.getBoundingClientRect();
    const margin = cell.height;
    if (cell.top - margin < box.top) {
      container.scrollTop += cell.top - margin - box.top;
    } else if (cell.bottom + margin > box.bottom) {
      container.scrollTop += cell.bottom + margin - box.bottom;
    }
  }, [activePly]);

  const pairs: MovePair[] = [];
  for (const move of moves) {
    let last = pairs[pairs.length - 1];
    if (!last || last.moveNumber !== move.moveNumber) {
      last = { moveNumber: move.moveNumber };
      pairs.push(last);
    }
    if (move.color === "w") {
      last.white = move;
    } else {
      last.black = move;
    }
  }

  const renderMoveCell = (move: MoveAnalysis | undefined) => {
    if (!move) return <span />;
    const isActive = move.ply === activePly;
    const meta = move.label ? LABEL_META[move.label] : null;

    return (
      <button
        ref={isActive ? activeRef : null}
        type="button"
        aria-current={isActive ? "true" : undefined}
        onClick={() => onSelectPly(move.ply)}
        className={`flex h-full min-w-0 items-center justify-between gap-2 rounded px-2 text-left font-mono text-sm -outline-offset-2 transition-colors ${
          isActive ? "bg-cell font-semibold text-gold" : "hover:bg-lifted"
        }`}
      >
        <span className="truncate">{move.san}</span>
        {meta && (
          <span
            className="shrink-0 font-sans text-xs font-medium"
            style={{ color: meta.color }}
          >
            {meta.display}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      ref={containerRef}
      data-testid="move-list"
      className="max-h-80 overflow-y-auto overscroll-contain px-3 py-2 lg:max-h-none lg:min-h-36 lg:flex-1"
      role="list"
      aria-label="Game moves"
    >
      {pairs.map((pair) => {
        const isActiveRow =
          activePly > 0 &&
          (pair.white?.ply === activePly || pair.black?.ply === activePly);
        return (
          <div
            key={pair.moveNumber}
            role="listitem"
            className={`grid h-[30px] grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-1 rounded ${
              isActiveRow ? "bg-row" : ""
            }`}
          >
            <span className="text-right font-mono text-xs text-muted tabular-nums">
              {pair.moveNumber}.
            </span>
            {renderMoveCell(pair.white)}
            {renderMoveCell(pair.black)}
          </div>
        );
      })}
    </div>
  );
}
