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

interface TimelinePoint {
  ply: number;
  winWhite: number;
  move: MoveAnalysis | null;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 112;
const PAD_X = 12;
const PAD_Y = 12;
const INNER_W = CHART_WIDTH - PAD_X * 2;
const INNER_H = CHART_HEIGHT - PAD_Y * 2;

function xForPly(ply: number, totalPlies: number): number {
  return PAD_X + (ply / totalPlies) * INNER_W;
}

function yForWin(winWhite: number): number {
  return PAD_Y + ((100 - winWhite) / 100) * INNER_H;
}

export function EvalTimeline({
  startingEval,
  moves,
  activePly,
  onSelectPly,
}: EvalTimelineProps) {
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
        result.push({
          ply: move.ply,
          winWhite: move.evalAfter.winChanceWhite,
          move,
        });
      }
    }
    return result;
  }, [startingEval, moves]);

  const totalPlies = Math.max(moves.length, 1);

  const linePath = useMemo(() => {
    if (points.length === 0) return "";
    return points
      .map(
        (pt, idx) =>
          `${idx === 0 ? "M" : "L"} ${xForPly(pt.ply, totalPlies).toFixed(1)} ${yForWin(pt.winWhite).toFixed(1)}`
      )
      .join(" ");
  }, [points, totalPlies]);

  const areaPath = useMemo(() => {
    if (points.length < 2) return "";
    const first = points[0];
    const last = points[points.length - 1];
    const baseY = yForWin(50).toFixed(1);
    return `${linePath} L ${xForPly(last.ply, totalPlies).toFixed(1)} ${baseY} L ${xForPly(first.ply, totalPlies).toFixed(1)} ${baseY} Z`;
  }, [linePath, points, totalPlies]);

  const bigMoments = useMemo(
    () => points.filter((pt) => pt.move && isBigMoment(pt.move.label)),
    [points]
  );

  const activePoint = points.find((pt) => pt.ply === activePly) ?? null;

  return (
    <section
      aria-label="Evaluation timeline"
      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span className="font-medium text-[var(--fg)]">Win chance timeline</span>
        <div className="flex items-center gap-3">
          {bigMoments.length > 0 ? (
            <span className="tabular-nums">
              {bigMoments.length} big {bigMoments.length === 1 ? "moment" : "moments"}
            </span>
          ) : (
            <span>Click any move to jump</span>
          )}
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded bg-[#14171c]">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="h-28 w-full cursor-pointer select-none"
          role="img"
          aria-label="Game win chance chart"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(
              0,
              Math.min(1, (e.clientX - rect.left - (PAD_X / CHART_WIDTH) * rect.width) / ((INNER_W / CHART_WIDTH) * rect.width))
            );
            const targetPly = Math.round(ratio * totalPlies);
            onSelectPly(Math.max(0, Math.min(moves.length, targetPly)));
          }}
        >
          <line
            x1={PAD_X}
            y1={yForWin(50)}
            x2={CHART_WIDTH - PAD_X}
            y2={yForWin(50)}
            stroke="#323844"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {areaPath && <path d={areaPath} fill="rgba(236, 233, 225, 0.12)" />}

          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#ece9e1"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {activePoint && (
            <>
              <line
                x1={xForPly(activePoint.ply, totalPlies)}
                y1={PAD_Y}
                x2={xForPly(activePoint.ply, totalPlies)}
                y2={CHART_HEIGHT - PAD_Y}
                stroke="#86b781"
                strokeWidth="1.25"
                strokeOpacity="0.8"
              />
              <circle
                cx={xForPly(activePoint.ply, totalPlies)}
                cy={yForWin(activePoint.winWhite)}
                r="4"
                fill="#86b781"
                stroke="#14171c"
                strokeWidth="1.5"
              />
            </>
          )}

          {bigMoments.map((pt) => {
            const move = pt.move!;
            const meta = LABEL_META[move.label!];
            const isSelected = pt.ply === activePly;
            const scoreText = move.evalAfter ? formatScore(move.evalAfter.score) : "";
            return (
              <g
                key={pt.ply}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPly(pt.ply);
                }}
                className="cursor-pointer"
              >
                <circle
                  cx={xForPly(pt.ply, totalPlies)}
                  cy={yForWin(pt.winWhite)}
                  r={isSelected ? 6 : 4.5}
                  fill={meta.color}
                  stroke="#14171c"
                  strokeWidth="1.5"
                >
                  <title>{`${move.moveNumber}${move.color === "w" ? "." : "..."} ${move.san} (${meta.display}${move.winChanceLost !== null ? `, -${move.winChanceLost.toFixed(1)} pts` : ""}${scoreText ? `, ${scoreText}` : ""})`}</title>
                </circle>
              </g>
            );
          })}
        </svg>
      </div>

      {bigMoments.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {bigMoments.map((pt) => {
            const move = pt.move!;
            const meta = LABEL_META[move.label!];
            const selected = pt.ply === activePly;
            return (
              <button
                key={pt.ply}
                type="button"
                onClick={() => onSelectPly(pt.ply)}
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs tabular-nums transition-colors ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--fg)]"
                    : `${meta.borderClass} ${meta.bgClass} ${meta.textClass} hover:brightness-110`
                }`}
              >
                <span>
                  {move.moveNumber}
                  {move.color === "w" ? "." : "..."} {move.san}
                </span>
                <span className="font-sans text-[10px] uppercase tracking-wide opacity-90">
                  {meta.display}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
