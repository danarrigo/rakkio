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
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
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
    return (
      <div className="flex h-40 items-center justify-center text-sm text-[var(--muted)]">
        Load a game to inspect moves.
      </div>
    );
  }

  const renderMoveCell = (move: MoveAnalysis | undefined) => {
    if (!move) return <div className="h-8" />;
    const isActive = move.ply === activePly;
    const meta = move.label ? LABEL_META[move.label] : null;

    return (
      <button
        ref={isActive ? activeRef : null}
        type="button"
        onClick={() => onSelectPly(move.ply)}
        className={`flex h-8 w-full items-center justify-between gap-1.5 rounded px-2 text-left font-mono text-sm tabular-nums transition-colors ${
          isActive
            ? "bg-[var(--accent)]/20 text-[var(--fg)] ring-1 ring-[var(--accent)]"
            : "text-[var(--fg)] hover:bg-white/5"
        }`}
      >
        <span className="truncate font-medium">{move.san}</span>
        {meta ? (
          <span
            className={`shrink-0 rounded border px-1.5 py-0.5 font-sans text-[10px] font-medium leading-none ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
          >
            {meta.display}
          </span>
        ) : (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/15" />
        )}
      </button>
    );
  };

  return (
    <div
      className="max-h-[340px] overflow-y-auto pr-1"
      role="list"
      aria-label="Game moves"
    >
      <div className="space-y-0.5">
        {pairs.map((pair) => (
          <div
            key={pair.moveNumber}
            role="listitem"
            className="grid grid-cols-[2.25rem_1fr_1fr] items-center gap-1"
          >
            <span className="pr-1 text-right font-mono text-xs text-[var(--muted)] tabular-nums">
              {pair.moveNumber}.
            </span>
            {renderMoveCell(pair.white)}
            {renderMoveCell(pair.black)}
          </div>
        ))}
      </div>
    </div>
  );
}
