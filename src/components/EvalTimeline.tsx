"use client";

import { useMemo } from "react";
import type { MoveAnalysis, PositionEval } from "@/lib/types";
import { LABEL_META } from "@/lib/labels";
import { formatScore, isBigMoment } from "@/lib/win-chance";

interface EvalTimelineProps {
  startingEval: PositionEval | null;
  moves: MoveAnalysis[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}

interface Point {
  x: number;
  y: number;
}

const PAD = 8;

function yForWin(winWhite: number): number {
  return PAD + ((100 - winWhite) / 100) * (100 - PAD * 2);
}

function smoothPath(points: Point[]): string {
  if (points.length < 2) return "";
  const slopes = points
    .slice(1)
    .map((p, i) => (p.y - points[i].y) / (p.x - points[i].x));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === points.length - 1) return slopes[i - 1];
    const [before, after] = [slopes[i - 1], slopes[i]];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points
    .map((p, i) => {
      if (i === 0) return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
      const prev = points[i - 1];
      const third = (p.x - prev.x) / 3;
      return `C ${(prev.x + third).toFixed(2)} ${(prev.y + tangents[i - 1] * third).toFixed(2)} ${(p.x - third).toFixed(2)} ${(p.y - tangents[i] * third).toFixed(2)} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    })
    .join(" ");
}

function moveName(move: MoveAnalysis): string {
  return `${move.moveNumber}${move.color === "w" ? "." : "..."} ${move.san}`;
}

function describeMoment(move: MoveAnalysis): string {
  const details = [LABEL_META[move.label!].display];
  if (move.winChanceLost !== null) details.push(`-${move.winChanceLost.toFixed(1)} pts`);
  if (move.evalAfter) details.push(formatScore(move.evalAfter.score));
  return `${moveName(move)} (${details.join(", ")})`;
}

export function EvalTimeline({
  startingEval,
  moves,
  activePly,
  onSelectPly,
}: EvalTimelineProps) {
  const totalPlies = Math.max(moves.length, 1);

  const { linePath, areaPath } = useMemo(() => {
    const points: Point[] = [
      { x: 0, y: yForWin(startingEval ? startingEval.winChanceWhite : 50) },
    ];
    for (const move of moves) {
      if (!move.evalAfter) continue;
      points.push({
        x: (move.ply / totalPlies) * 100,
        y: yForWin(move.evalAfter.winChanceWhite),
      });
    }
    const line = smoothPath(points);
    return {
      linePath: line,
      areaPath: line && `${line} L ${points[points.length - 1].x} 100 L 0 100 Z`,
    };
  }, [startingEval, moves, totalPlies]);

  const bigMoments = useMemo(
    () => moves.filter((move) => move.evalAfter && isBigMoment(move.label)),
    [moves]
  );

  const activeEval =
    activePly === 0 ? startingEval : moves[activePly - 1]?.evalAfter ?? null;
  const activeX = (activePly / totalPlies) * 100;

  return (
    <div
      data-testid="timeline"
      aria-label="Win chance timeline"
      className="relative h-12 w-full cursor-pointer rounded-md border border-seam bg-panel px-2.5 select-none"
      onClick={(e) => {
        const track = e.currentTarget.firstElementChild!.getBoundingClientRect();
        const ratio = (e.clientX - track.left) / track.width;
        onSelectPly(
          Math.max(0, Math.min(moves.length, Math.round(ratio * totalPlies)))
        );
      }}
    >
      <div className="relative h-full">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          role="img"
          aria-label="White win chance after every move"
        >
          {areaPath && <path d={areaPath} fill="rgba(24, 24, 27, 0.08)" />}
          <line
            x1="0"
            y1="50"
            x2="100"
            y2="50"
            stroke="#d4d4d8"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={linePath}
            fill="none"
            stroke="#27272a"
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={activeX}
            y1="0"
            x2={activeX}
            y2="100"
            stroke="rgba(24, 24, 27, 0.4)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {activeEval && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory ring-2 ring-panel"
            style={{ left: `${activeX}%`, top: `${yForWin(activeEval.winChanceWhite)}%` }}
          />
        )}

        {bigMoments.map((move) => (
          <button
            key={move.ply}
            type="button"
            aria-label={`Go to ${describeMoment(move)}`}
            title={describeMoment(move)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPly(move.ply);
            }}
            className="absolute flex h-6 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded"
            style={{
              left: `${(move.ply / totalPlies) * 100}%`,
              top: `${yForWin(move.evalAfter!.winChanceWhite)}%`,
            }}
          >
            <span
              className={`shrink-0 rounded-full ring-2 ring-panel transition-transform hover:scale-125 ${
                move.ply === activePly ? "h-3 w-3" : "h-2.5 w-2.5"
              }`}
              style={{ backgroundColor: LABEL_META[move.label!].color }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
