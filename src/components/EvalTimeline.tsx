"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MoveAnalysis, PositionEval } from "@/lib/types";
import { LABEL_META } from "@/lib/labels";
import { formatScore, isBigMoment } from "@/lib/win-chance";
import { LabelBadge } from "./LabelBadge";

interface EvalTimelineProps {
  startingEval: PositionEval | null;
  moves: MoveAnalysis[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}

interface TimelinePoint {
  ply: number;
  winWhite: number;
  move: MoveAnalysis | null;
}

const HEIGHT = 124;
const PAD_X = 1;
const PLOT_TOP = 8;
const PLOT_BOTTOM = 104;

function yForWin(winWhite: number): number {
  return PLOT_TOP + ((100 - winWhite) / 100) * (PLOT_BOTTOM - PLOT_TOP);
}

function moveName(move: MoveAnalysis): string {
  return `${move.moveNumber}${move.color === "w" ? "." : "..."} ${move.san}`;
}

export function EvalTimeline({
  startingEval,
  moves,
  activePly,
  onSelectPly,
}: EvalTimelineProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(600);
  const [hoverPly, setHoverPly] = useState<number | null>(null);

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(200, Math.round(entry.contentRect.width)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points = useMemo<TimelinePoint[]>(() => {
    const result: TimelinePoint[] = [
      {
        ply: 0,
        winWhite: startingEval ? startingEval.winChanceWhite : 50,
        move: null,
      },
    ];
    for (const move of moves) {
      if (move.evalAfter) {
        result.push({ ply: move.ply, winWhite: move.evalAfter.winChanceWhite, move });
      }
    }
    return result;
  }, [startingEval, moves]);

  const totalPlies = Math.max(moves.length, 1);
  const xForPly = (ply: number) => PAD_X + (ply / totalPlies) * (width - PAD_X * 2);

  const linePath = points
    .map(
      (pt, idx) =>
        `${idx === 0 ? "M" : "L"} ${xForPly(pt.ply).toFixed(1)} ${yForWin(pt.winWhite).toFixed(1)}`
    )
    .join(" ");
  const firstX = xForPly(points[0].ply).toFixed(1);
  const lastX = xForPly(points[points.length - 1].ply).toFixed(1);
  const areaTo = (y: number) => `${linePath} L ${lastX} ${y} L ${firstX} ${y} Z`;

  const lastMoveNumber = moves[moves.length - 1]?.moveNumber ?? 0;
  const tickStep = [5, 10, 20, 50].find((step) => lastMoveNumber / step <= 8) ?? 100;
  const ticks = moves.filter(
    (move) => move.color === "w" && move.moveNumber % tickStep === 0
  );

  const bigMoments = points.filter((pt) => pt.move && isBigMoment(pt.move.label));
  const activePoint = points.find((pt) => pt.ply === activePly) ?? null;
  const hoverPoint = points.find((pt) => pt.ply === hoverPly) ?? null;
  const readout = hoverPoint ?? activePoint;

  const plyFromPointer = (e: React.MouseEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const ratio = (x - PAD_X) / (width - PAD_X * 2);
    return Math.max(0, Math.min(moves.length, Math.round(ratio * totalPlies)));
  };

  return (
    <section aria-label="Evaluation timeline">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-lg font-semibold leading-tight">Win chance</h2>
        {readout && (
          <span className="truncate text-sm text-muted tabular-nums">
            {readout.move ? (
              <span className="font-mono text-ink">{moveName(readout.move)}</span>
            ) : (
              "Start"
            )}
            <span className="ml-2">White {readout.winWhite.toFixed(0)}%</span>
          </span>
        )}
      </div>

      <div ref={chartRef} className="w-full">
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          height={HEIGHT}
          className="block w-full cursor-pointer overflow-visible select-none"
          role="img"
          aria-label="Game win chance chart"
          onClick={(e) => onSelectPly(plyFromPointer(e))}
          onMouseMove={(e) => setHoverPly(plyFromPointer(e))}
          onMouseLeave={() => setHoverPly(null)}
        >
          <rect
            x={PAD_X}
            y={PLOT_TOP}
            width={width - PAD_X * 2}
            height={PLOT_BOTTOM - PLOT_TOP}
            fill="#ede6d8"
          />
          {points.length > 1 && (
            <>
              <path d={areaTo(PLOT_TOP)} fill="#cbb698" />
              <path d={areaTo(PLOT_BOTTOM)} fill="#fffdf8" />
            </>
          )}

          {[25, 75].map((win) => (
            <line
              key={win}
              x1={PAD_X}
              x2={width - PAD_X}
              y1={yForWin(win)}
              y2={yForWin(win)}
              stroke="#1f1a16"
              strokeOpacity="0.09"
            />
          ))}
          <line
            x1={PAD_X}
            x2={width - PAD_X}
            y1={yForWin(50)}
            y2={yForWin(50)}
            stroke="#64584c"
            strokeOpacity="0.6"
            strokeDasharray="3 4"
          />
          <rect
            x={PAD_X}
            y={PLOT_TOP}
            width={width - PAD_X * 2}
            height={PLOT_BOTTOM - PLOT_TOP}
            fill="none"
            stroke="#bfae96"
          />

          {ticks.map((move) => (
            <text
              key={move.ply}
              x={xForPly(move.ply)}
              y={HEIGHT - 4}
              textAnchor="middle"
              fontSize="11"
              fill="#64584c"
              className="tabular-nums"
            >
              {move.moveNumber}
            </text>
          ))}

          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#2b211a"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {hoverPoint && hoverPoint.ply !== activePly && (
            <line
              x1={xForPly(hoverPoint.ply)}
              x2={xForPly(hoverPoint.ply)}
              y1={PLOT_TOP}
              y2={PLOT_BOTTOM}
              stroke="#6b4226"
              strokeOpacity="0.45"
            />
          )}

          {activePoint && (
            <>
              <line
                x1={xForPly(activePoint.ply)}
                x2={xForPly(activePoint.ply)}
                y1={PLOT_TOP}
                y2={PLOT_BOTTOM}
                stroke="#6b4226"
                strokeWidth="1.5"
              />
              <circle
                cx={xForPly(activePoint.ply)}
                cy={yForWin(activePoint.winWhite)}
                r="4.5"
                fill="#6b4226"
                stroke="#fffdf8"
                strokeWidth="1.5"
              />
            </>
          )}

          {bigMoments.map((pt) => {
            const move = pt.move!;
            const meta = LABEL_META[move.label!];
            const scoreText = move.evalAfter ? formatScore(move.evalAfter.score) : "";
            return (
              <g
                key={pt.ply}
                data-big-moment={pt.ply}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPly(pt.ply);
                }}
              >
                <title>{`${moveName(move)} (${meta.display}${move.winChanceLost !== null ? `, -${move.winChanceLost.toFixed(1)} pts` : ""}${scoreText ? `, ${scoreText}` : ""})`}</title>
                <circle
                  cx={xForPly(pt.ply)}
                  cy={yForWin(pt.winWhite)}
                  r="11"
                  fill="transparent"
                />
                <circle
                  cx={xForPly(pt.ply)}
                  cy={yForWin(pt.winWhite)}
                  r={pt.ply === activePly ? 7 : 5.5}
                  fill={meta.color}
                  stroke="#fffdf8"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {bigMoments.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-1">
          <h3 className="mr-1 text-sm text-muted">Big moments</h3>
          {bigMoments.map((pt) => {
            const move = pt.move!;
            const selected = pt.ply === activePly;
            return (
              <button
                key={pt.ply}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectPly(pt.ply)}
                className={`inline-flex min-h-9 items-center gap-2 rounded-md px-2 text-sm transition-colors ${
                  selected ? "bg-[#e6d6bb]" : "hover:bg-sunk"
                }`}
              >
                <span className="font-mono font-medium tabular-nums">{moveName(move)}</span>
                <LabelBadge label={move.label!} />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
