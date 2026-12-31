"use client";

import { useEffect, useRef } from "react";
import type { MoveAnalysis } from "@/lib/types";
import { MoveSymbol } from "./MoveSymbol";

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

    return (
      <button
        ref={isActive ? activeRef : null}
        type="button"
        aria-current={isActive ? "true" : undefined}
        onClick={() => onSelectPly(move.ply)}
        className={`flex h-full min-w-0 items-center justify-between gap-2 rounded-md px-2 text-left font-mono text-[13px] -outline-offset-2 transition-colors ${
          isActive
            ? "bg-cell font-semibold text-ivory ring-1 ring-black/[0.08]"
            : "text-ivory/90 hover:bg-lifted"
        }`}
      >
        <span className="truncate">{move.san}</span>
        {move.label && <MoveSymbol label={move.label} size="sm" />}
      </button>
    );
  };

  return (
    <div
      ref={containerRef}
      data-testid="move-list"
      className="max-h-96 overflow-y-auto overscroll-contain px-3.5 py-2.5 lg:max-h-none lg:min-h-48 lg:flex-1"
      role="list"
      aria-label="Game moves"
    >
      <div className="space-y-0.5">
        {pairs.map((pair) => {
          const isActiveRow =
            activePly > 0 &&
            (pair.white?.ply === activePly || pair.black?.ply === activePly);
          return (
            <div
              key={pair.moveNumber}
              role="listitem"
              className={`grid h-8 grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-1 rounded-md ${
                isActiveRow ? "bg-row/80" : ""
              }`}
            >
              <span className="pr-1 text-right font-mono text-[11px] text-subtle tabular-nums">
                {pair.moveNumber}.
              </span>
              {renderMoveCell(pair.white)}
              {renderMoveCell(pair.black)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
