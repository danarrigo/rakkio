"use client";

import { useMemo } from "react";
import { Chessboard, defaultArrowOptions } from "react-chessboard";
import type { Arrow } from "react-chessboard";
import { STANDARD_START_FEN } from "@/lib/pgn";
import type { GameReview, MoveAnalysis, SideColor } from "@/lib/types";
import { EvalBar } from "./EvalBar";

interface BoardStageProps {
  review: GameReview | null;
  activeMove: MoveAnalysis | null;
  activePly: number;
  flipped: boolean;
  showBestArrow: boolean;
  onSelectPly: (ply: number) => void;
  onFlip: () => void;
  onToggleBestArrow: () => void;
}

const LAST_MOVE_STYLE = { backgroundColor: "rgba(229, 169, 60, 0.34)" };
const NOTATION_STYLE: React.CSSProperties = {
  position: "absolute",
  fontSize: "clamp(8px, 2.3cqw, 12px)",
  fontWeight: 600,
  lineHeight: 1,
  userSelect: "none",
};

export function BoardStage({
  review,
  activeMove,
  activePly,
  flipped,
  showBestArrow,
  onSelectPly,
  onFlip,
  onToggleBestArrow,
}: BoardStageProps) {
  const totalPlies = review?.moves.length ?? 0;
  const position = activeMove
    ? activeMove.fenAfter
    : review?.startingFen ?? STANDARD_START_FEN;
  const evaluation = activeMove
    ? activeMove.evalAfter
    : review?.startingEval ?? null;

  const arrows = useMemo<Arrow[]>(() => {
    if (!showBestArrow || !activeMove?.evalBefore) return [];
    const best = activeMove.evalBefore.lines[0];
    if (!best || best.bestMoveUci === activeMove.uci || best.bestMoveUci.length < 4) {
      return [];
    }
    return [
      {
        startSquare: best.bestMoveUci.slice(0, 2),
        endSquare: best.bestMoveUci.slice(2, 4),
        color: "#0f9f68",
      },
    ];
  }, [activeMove, showBestArrow]);

  const squareStyles = useMemo<Record<string, React.CSSProperties>>(
    () =>
      activeMove
        ? { [activeMove.from]: LAST_MOVE_STYLE, [activeMove.to]: LAST_MOVE_STYLE }
        : {},
    [activeMove]
  );

  return (
    <main className="arena-stage flex min-w-0 flex-col items-center justify-center pt-1 pb-2 lg:h-full lg:flex-1 lg:overflow-y-auto lg:py-0">
      <h1 className="sr-only">Rakkio game review</h1>
      <div className="arena-board my-auto">
        <PlayerBar review={review} side={flipped ? "w" : "b"} />

        <div className="flex overflow-hidden rounded-[4px] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
          <EvalBar evaluation={evaluation} flipped={flipped} />
          <div
            data-testid="board"
            className="aspect-square w-[var(--board-size)] shrink-0"
          >
            <Chessboard
              options={{
                id: "rakkio-board",
                position,
                boardOrientation: flipped ? "black" : "white",
                allowDragging: false,
                showNotation: true,
                animationDurationInMs: 160,
                arrows,
                arrowOptions: { ...defaultArrowOptions, opacity: 0.88 },
                squareStyles,
                darkSquareStyle: { backgroundColor: "#8c6a4a" },
                lightSquareStyle: { backgroundColor: "#e6dfd1" },
                darkSquareNotationStyle: { color: "#fbf6ec" },
                lightSquareNotationStyle: { color: "#694a30" },
                alphaNotationStyle: { ...NOTATION_STYLE, bottom: 2, right: 3 },
                numericNotationStyle: { ...NOTATION_STYLE, top: 2, left: 3 },
              }}
            />
          </div>
        </div>

        <PlayerBar review={review} side={flipped ? "b" : "w"} />

        <div className="flex h-11 items-center justify-between gap-1 text-[13px] font-medium max-[359px]:text-xs">
          <div className="flex items-center">
            <TransportButton
              label="First move"
              disabled={activePly === 0}
              onClick={() => onSelectPly(0)}
            >
              <path d="M6 6v12M18 6l-8 6 8 6V6z" />
            </TransportButton>
            <TransportButton
              label="Previous move"
              disabled={activePly === 0}
              onClick={() => onSelectPly(activePly - 1)}
            >
              <path d="M15 6l-6 6 6 6" />
            </TransportButton>
            <TransportButton
              label="Next move"
              disabled={activePly >= totalPlies}
              onClick={() => onSelectPly(activePly + 1)}
            >
              <path d="M9 6l6 6-6 6" />
            </TransportButton>
            <TransportButton
              label="Last move"
              disabled={activePly >= totalPlies}
              onClick={() => onSelectPly(totalPlies)}
            >
              <path d="M18 6v12M6 6l8 6-8 6V6z" />
            </TransportButton>
          </div>

          <span className="font-mono whitespace-nowrap text-muted tabular-nums">
            {activePly} / {totalPlies}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-pressed={showBestArrow}
              onClick={onToggleBestArrow}
              className={`h-9 rounded px-2.5 max-[359px]:px-1.5 whitespace-nowrap transition-colors hover:text-ivory ${
                showBestArrow ? "bg-lifted text-ivory" : "text-muted"
              }`}
            >
              Best arrow
            </button>
            <button
              type="button"
              onClick={onFlip}
              title="Flip board (F)"
              className="h-9 rounded px-2.5 max-[359px]:px-1.5 text-muted transition-colors hover:bg-lifted hover:text-ivory"
            >
              Flip
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function PlayerBar({ review, side }: { review: GameReview | null; side: SideColor }) {
  const isWhite = side === "w";
  const name = isWhite
    ? review?.metadata.white ?? "White"
    : review?.metadata.black ?? "Black";
  const elo = isWhite ? review?.metadata.whiteElo : review?.metadata.blackElo;
  const accuracy = review?.summary[isWhite ? "white" : "black"].accuracy ?? null;

  return (
    <div className="flex h-9 items-center justify-between gap-3 text-sm">
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 shrink-0 rounded-[2px] border ${
            isWhite ? "border-[#ece8df] bg-[#ece8df]" : "border-[#6b7482] bg-[#1c1f24]"
          }`}
        />
        <span className="truncate font-medium">{name}</span>
        {elo && (
          <span className="font-mono text-xs text-muted tabular-nums">{elo}</span>
        )}
      </div>
      {accuracy !== null && (
        <span className="shrink-0 text-xs text-muted">
          Accuracy{" "}
          <span className="font-mono text-ivory tabular-nums">
            {accuracy.toFixed(1)}%
          </span>
        </span>
      )}
    </div>
  );
}

function TransportButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 max-[359px]:w-8 items-center justify-center rounded text-ivory transition-colors hover:bg-lifted disabled:cursor-default disabled:bg-transparent disabled:opacity-35"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[18px] w-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </button>
  );
}
