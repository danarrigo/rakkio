"use client";

import { useEffect, useRef } from "react";
import type { MoveAnalysis } from "@/lib/types";
import { LabelBadge } from "./LabelBadge";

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
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (activePly === 0) {
      list.scrollTo({ top: 0 });
      return;
    }
    const active = activeRef.current;
    if (!active) return;
    const listBox = list.getBoundingClientRect();
    const activeBox = active.getBoundingClientRect();
    if (activeBox.top < listBox.top) {
      list.scrollBy({ top: activeBox.top - listBox.top - 8 });
    } else if (activeBox.bottom > listBox.bottom) {
      list.scrollBy({ top: activeBox.bottom - listBox.bottom + 8 });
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

  if (moves.length === 0) {
    return <p className="text-sm text-muted">Moves appear here once the game loads.</p>;
  }

  const renderMoveCell = (move: MoveAnalysis | undefined) => {
    if (!move) return <div className="h-9" />;
    const isActive = move.ply === activePly;

    return (
      <button
        ref={isActive ? activeRef : null}
        type="button"
        aria-current={isActive ? "true" : undefined}
        onClick={() => onSelectPly(move.ply)}
        className={`flex h-9 w-full min-w-0 items-center justify-between gap-1.5 rounded px-2 text-left font-mono text-sm tabular-nums transition-colors focus-visible:-outline-offset-2 ${
          isActive ? "bg-[#e6d6bb] font-bold" : "font-medium hover:bg-sunk"
        }`}
      >
        <span className="truncate">{move.san}</span>
        {move.label && <LabelBadge label={move.label} />}
      </button>
    );
  };

  return (
    <div
      ref={listRef}
      className="max-h-[348px] overflow-y-auto overscroll-contain pr-2"
      role="list"
      aria-label="Game moves"
    >
      {pairs.map((pair) => (
        <div
          key={pair.moveNumber}
          role="listitem"
          className="grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-1.5 border-b border-line/70 py-px last:border-b-0 sm:gap-x-3"
        >
          <span className="text-right font-mono text-[13px] text-muted tabular-nums">
            {pair.moveNumber}.
          </span>
          {renderMoveCell(pair.white)}
          {renderMoveCell(pair.black)}
        </div>
      ))}
    </div>
  );
}
