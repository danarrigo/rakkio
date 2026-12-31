"use client";

import { useCallback, useMemo } from "react";
import { Chessboard, defaultArrowOptions } from "react-chessboard";
import type { Arrow, PieceRenderObject, SquareRenderer } from "react-chessboard";
import { STANDARD_START_FEN } from "@/lib/pgn";
import type { GameReview, MoveAnalysis, PositionEval, Score, SideColor } from "@/lib/types";
import { scoreToWinChanceWhite } from "@/lib/win-chance";
import { EvalBar } from "./EvalBar";
import { EvalTimeline } from "./EvalTimeline";
import { MoveSymbol } from "./MoveSymbol";

export interface BoardPreview {
  fen: string;
  from?: string;
  to?: string;
  nextMoveUci?: string;
  score: Score;
  kind: "best" | "refutation";
}

interface BoardStageProps {
  review: GameReview | null;
  activeMove: MoveAnalysis | null;
  activePly: number;
  flipped: boolean;
  showBestArrow: boolean;
  preview?: BoardPreview | null;
  onSelectPly: (ply: number) => void;
  onFlip: () => void;
  onToggleBestArrow: () => void;
}

const PIECE_CODES = [
  "wP",
  "wN",
  "wB",
  "wR",
  "wQ",
  "wK",
  "bP",
  "bN",
  "bB",
  "bR",
  "bQ",
  "bK",
] as const;

const CBURNETT_PIECES: PieceRenderObject = Object.fromEntries(
  PIECE_CODES.map((code) => [
    code,
    (props) => (
      <span className="flex h-full w-full items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/pieces/cburnett/${code}.svg`}
          alt=""
          draggable={false}
          style={props?.svgStyle}
          className="h-[88%] w-[88%] select-none object-contain"
        />
      </span>
    ),
  ])
);

const LAST_MOVE_STYLE = { backgroundColor: "rgba(234, 179, 8, 0.3)" };
const PREVIEW_BEST_STYLE = { backgroundColor: "rgba(21, 128, 61, 0.24)" };
const PREVIEW_REF_STYLE = { backgroundColor: "rgba(190, 18, 60, 0.22)" };
const NOTATION_STYLE: React.CSSProperties = {
  position: "absolute",
  fontSize: "clamp(8px, 1.75cqw, 11px)",
  fontWeight: 600,
  lineHeight: 1,
  userSelect: "none",
  opacity: 0.72,
};

export function BoardStage({
  review,
  activeMove,
  activePly,
  flipped,
  showBestArrow,
  preview = null,
  onSelectPly,
  onFlip,
  onToggleBestArrow,
}: BoardStageProps) {
  const totalPlies = review?.moves.length ?? 0;
  const position = preview
    ? preview.fen
    : activeMove
    ? activeMove.fenAfter
    : review?.startingFen ?? STANDARD_START_FEN;

  const evaluation = useMemo<PositionEval | null>(() => {
    if (preview) {
      return {
        depth: 0,
        score: preview.score,
        winChanceWhite: scoreToWinChanceWhite(preview.score),
        lines: [],
      };
    }
    return activeMove ? activeMove.evalAfter : review?.startingEval ?? null;
  }, [preview, activeMove, review?.startingEval]);

  const arrows = useMemo<Arrow[]>(() => {
    if (preview) {
      if (!preview.nextMoveUci || preview.nextMoveUci.length < 4) return [];
      return [
        {
          startSquare: preview.nextMoveUci.slice(0, 2),
          endSquare: preview.nextMoveUci.slice(2, 4),
          color: preview.kind === "best" ? "#15803d" : "#be123c",
        },
      ];
    }
    if (!showBestArrow || !activeMove?.evalBefore) return [];
    const best = activeMove.evalBefore.lines[0];
    if (!best || best.bestMoveUci === activeMove.uci || best.bestMoveUci.length < 4) {
      return [];
    }
    return [
      {
        startSquare: best.bestMoveUci.slice(0, 2),
        endSquare: best.bestMoveUci.slice(2, 4),
        color: "#15803d",
      },
    ];
  }, [activeMove, showBestArrow, preview]);

  const squareStyles = useMemo<Record<string, React.CSSProperties>>(() => {
    if (preview) {
      if (!preview.from || !preview.to) return {};
      const tint = preview.kind === "best" ? PREVIEW_BEST_STYLE : PREVIEW_REF_STYLE;
      return { [preview.from]: tint, [preview.to]: tint };
    }
    return activeMove
      ? { [activeMove.from]: LAST_MOVE_STYLE, [activeMove.to]: LAST_MOVE_STYLE }
      : {};
  }, [activeMove, preview]);

  const squareRenderer = useCallback<SquareRenderer>(
    ({ square, children }) => {
      const showBadge = Boolean(
        !preview && activeMove && activeMove.to === square && activeMove.label
      );
      return (
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            ...squareStyles[square],
          }}
        >
          {children}
          {showBadge && activeMove?.label && (
            <span className="pointer-events-none absolute top-[3px] right-[3px] z-20">
              <MoveSymbol label={activeMove.label} size="board" />
            </span>
          )}
        </div>
      );
    },
    [activeMove, preview, squareStyles]
  );

  return (
    <main className="arena-stage flex min-w-0 flex-col items-center justify-center pt-3 pb-3 lg:h-full lg:flex-1 lg:overflow-y-auto lg:py-4">
      <h1 className="sr-only">Rakkio game review</h1>
      <div className="arena-board my-auto flex flex-col gap-2">
        {review && <PlayerBar review={review} side={flipped ? "w" : "b"} />}

        <div className="flex overflow-hidden rounded-[6px] ring-1 ring-black/10 shadow-[0_12px_36px_rgba(9,9,11,0.1)]">
          <EvalBar evaluation={evaluation} flipped={flipped} />
          <div
            data-testid="board"
            className="aspect-square w-[var(--board-size)] shrink-0"
          >
            <Chessboard
              options={{
                id: "rakkio-board",
                position,
                pieces: CBURNETT_PIECES,
                boardOrientation: flipped ? "black" : "white",
                allowDragging: false,
                showNotation: true,
                animationDurationInMs: 150,
                arrows,
                arrowOptions: { ...defaultArrowOptions, opacity: 0.78 },
                squareStyles,
                squareRenderer,
                darkSquareStyle: { backgroundColor: "#a37b58" },
                lightSquareStyle: { backgroundColor: "#ede0cc" },
                darkSquareNotationStyle: { color: "#fbf6ec" },
                lightSquareNotationStyle: { color: "#6e4e34" },
                alphaNotationStyle: { ...NOTATION_STYLE, bottom: 2, right: 3 },
                numericNotationStyle: { ...NOTATION_STYLE, top: 2, left: 3 },
              }}
            />
          </div>
        </div>

        {review && <PlayerBar review={review} side={flipped ? "b" : "w"} />}

        {review && (
          <>
            <div className="flex h-8 items-center justify-between gap-2 text-xs font-medium">
              <div className="flex items-center gap-0.5">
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

              <span className="font-mono text-[11px] whitespace-nowrap text-subtle tabular-nums">
                {activePly} / {totalPlies}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={showBestArrow}
                  onClick={onToggleBestArrow}
                  className={`h-7 rounded-md px-2.5 whitespace-nowrap transition-colors ${
                    showBestArrow
                      ? "bg-panel text-ivory shadow-xs ring-1 ring-black/10"
                      : "text-muted hover:text-ivory"
                  }`}
                >
                  Best arrow
                </button>
                <button
                  type="button"
                  onClick={onFlip}
                  title="Flip board (F)"
                  className="h-7 rounded-md px-2.5 text-muted transition-colors hover:bg-lifted hover:text-ivory"
                >
                  Flip
                </button>
              </div>
            </div>

            <EvalTimeline
              startingEval={review.startingEval}
              moves={review.moves}
              activePly={activePly}
              onSelectPly={onSelectPly}
            />
          </>
        )}
      </div>
    </main>
  );
}

function PlayerBar({ review, side }: { review: GameReview; side: SideColor }) {
  const isWhite = side === "w";
  const name = isWhite ? review.metadata.white : review.metadata.black;
  const elo = isWhite ? review.metadata.whiteElo : review.metadata.blackElo;
  const accuracy = review.summary[isWhite ? "white" : "black"].accuracy;

  return (
    <div className="flex h-6 items-center justify-between gap-3 px-0.5 text-[13px]">
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${
            isWhite ? "bg-white ring-1 ring-black/25" : "bg-[#18181b]"
          }`}
        />
        <span className="truncate font-medium text-ivory">{name}</span>
        {elo && (
          <span className="font-mono text-[11px] text-subtle tabular-nums">{elo}</span>
        )}
      </div>
      {accuracy !== null && (
        <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
          {accuracy.toFixed(1)}%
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
      className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-lifted hover:text-ivory disabled:cursor-default disabled:bg-transparent disabled:opacity-30"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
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
