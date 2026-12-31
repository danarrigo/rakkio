"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chessboard } from "react-chessboard";
import type { Arrow } from "react-chessboard";
import { parsePgnGame, SAMPLE_PGN, STANDARD_START_FEN } from "@/lib/pgn";
import { runGameReview } from "@/lib/review-runner";
import { StockfishWorkerClient } from "@/lib/stockfish-client";
import { deleteReview, listReviews, saveReview } from "@/lib/storage";
import type { GameReview } from "@/lib/types";
import { EngineLinesPanel } from "./EngineLinesPanel";
import { EvalBar } from "./EvalBar";
import { EvalTimeline } from "./EvalTimeline";
import { MoveList } from "./MoveList";
import { PgnInputPanel } from "./PgnInputPanel";
import { SavedReviewsPanel } from "./SavedReviewsPanel";
import { SummaryStrip } from "./SummaryStrip";

type SideTab = "review" | "paste" | "saved";

export function RakkioApp() {
  const [pgnText, setPgnText] = useState(SAMPLE_PGN);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<GameReview | null>(null);
  const [savedReviews, setSavedReviews] = useState<GameReview[]>([]);
  const [activePly, setActivePly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showBestArrow, setShowBestArrow] = useState(true);
  const [activeTab, setActiveTab] = useState<SideTab>("paste");
  const [progress, setProgress] = useState<{
    completed: number;
    total: number;
    startedAt: number;
  } | null>(null);

  const engineRef = useRef<StockfishWorkerClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let mounted = true;
    listReviews()
      .then((items) => {
        if (mounted) setSavedReviews(items);
      })
      .catch(() => {});

    return () => {
      mounted = false;
      abortRef.current?.abort();
      engineRef.current?.terminate();
    };
  }, []);

  const totalPlies = review?.moves.length ?? 0;

  const clampPly = useCallback(
    (ply: number) => Math.max(0, Math.min(totalPlies, ply)),
    [totalPlies]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActivePly((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setActivePly((prev) => Math.min(totalPlies, prev + 1));
      } else if (e.key === "Home") {
        e.preventDefault();
        setActivePly(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setActivePly(totalPlies);
      } else if (e.key === "f" || e.key === "F") {
        setFlipped((prev) => !prev);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [totalPlies]);

  const stopAnalysis = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setProgress(null);
  }, []);

  const handleStartReview = useCallback(
    async (rawPgn: string) => {
      setError(null);
      let parsed;
      try {
        parsed = parsePgnGame(rawPgn);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not parse PGN.");
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!engineRef.current) {
        engineRef.current = new StockfishWorkerClient();
      }

      setActivePly(0);
      setActiveTab("review");
      setProgress({
        completed: 0,
        total: parsed.moves.length + 1,
        startedAt: Date.now(),
      });

      try {
        const finalReview = await runGameReview(parsed, engineRef.current, {
          depth: 13,
          movetimeMs: 450,
          multiPv: 3,
          signal: controller.signal,
          onProgress: ({ review: partial, completedPositions, totalPositions }) => {
            setReview(partial);
            setProgress((prev) => ({
              completed: completedPositions,
              total: totalPositions,
              startedAt: prev?.startedAt ?? Date.now(),
            }));
          },
        });

        setReview(finalReview);
        setProgress(null);
        await saveReview(finalReview);
        const refreshed = await listReviews();
        setSavedReviews(refreshed);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setProgress(null);
        setError(
          err instanceof Error
            ? err.message
            : "Stockfish failed while reviewing this game."
        );
      }
    },
    []
  );

  const handleOpenSaved = useCallback(
    (saved: GameReview) => {
      stopAnalysis();
      setError(null);
      setReview(saved);
      setPgnText(saved.pgn);
      setActivePly(0);
      setActiveTab("review");
    },
    [stopAnalysis]
  );

  const handleDeleteSaved = useCallback(
    async (id: string) => {
      await deleteReview(id);
      const refreshed = await listReviews();
      setSavedReviews(refreshed);
      if (review?.id === id) {
        setReview(null);
        setActivePly(0);
      }
    },
    [review?.id]
  );

  const activeMove =
    review && activePly > 0 ? review.moves[activePly - 1] ?? null : null;

  const currentFen = activeMove
    ? activeMove.fenAfter
    : review?.startingFen ?? STANDARD_START_FEN;

  const currentEval = activeMove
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
        color: "rgba(74, 222, 128, 0.8)",
      },
    ];
  }, [activeMove, showBestArrow]);

  const squareStyles = useMemo<Record<string, React.CSSProperties>>(() => {
    if (!activeMove) return {};
    return {
      [activeMove.from]: { backgroundColor: "rgba(250, 204, 21, 0.28)" },
      [activeMove.to]: { backgroundColor: "rgba(250, 204, 21, 0.42)" },
    };
  }, [activeMove]);

  const topPlayer = flipped
    ? {
        name: review?.metadata.white ?? "White",
        elo: review?.metadata.whiteElo,
        accuracy: review?.summary.white.accuracy ?? null,
      }
    : {
        name: review?.metadata.black ?? "Black",
        elo: review?.metadata.blackElo,
        accuracy: review?.summary.black.accuracy ?? null,
      };

  const bottomPlayer = flipped
    ? {
        name: review?.metadata.black ?? "Black",
        elo: review?.metadata.blackElo,
        accuracy: review?.summary.black.accuracy ?? null,
      }
    : {
        name: review?.metadata.white ?? "White",
        elo: review?.metadata.whiteElo,
        accuracy: review?.summary.white.accuracy ?? null,
      };

  const isAnalyzing = progress !== null;
  const progressPct =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6 text-[var(--accent)]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 19h8" />
              <path d="M7 22h10" />
              <path d="M9 19l1-7h4l1 7" />
              <path d="M8 8h8l-1 4H9L8 8z" />
              <path d="M8 8V4h2.5v2h3V4H16v4" />
            </svg>
            <span className="text-lg font-semibold tracking-tight text-[var(--fg)]">
              Rakkio
            </span>
            {review?.metadata.opening && (
              <span className="hidden truncate text-xs text-[var(--muted)] md:inline">
                {review.metadata.opening.eco} {review.metadata.opening.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isAnalyzing && (
              <div className="flex items-center gap-2.5 rounded-md border border-[var(--border)] bg-[#14171c] px-3 py-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
                <span className="font-mono tabular-nums text-[var(--fg)]">
                  Analyzing {progress.completed}/{progress.total} ({progressPct}%)
                </span>
                <button
                  type="button"
                  onClick={stopAnalysis}
                  className="text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  Stop
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("paste")}
              className="rounded-md border border-[var(--border)] bg-[#14171c] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[#3e4654]"
            >
              New review
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,560px)_minmax(320px,1fr)]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1 text-sm">
            <div className="flex items-center gap-2 truncate">
              <span className="font-medium text-[var(--fg)]">{topPlayer.name}</span>
              {topPlayer.elo && (
                <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                  ({topPlayer.elo})
                </span>
              )}
            </div>
            {topPlayer.accuracy !== null && (
              <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                {topPlayer.accuracy.toFixed(1)}%
              </span>
            )}
          </div>

          <div className="flex items-stretch gap-2.5">
            <EvalBar evaluation={currentEval} flipped={flipped} />
            <div className="w-full max-w-[520px]">
              <Chessboard
                options={{
                  id: "rakkio-board",
                  position: currentFen,
                  boardOrientation: flipped ? "black" : "white",
                  allowDragging: false,
                  showNotation: true,
                  animationDurationInMs: 160,
                  arrows,
                  squareStyles,
                  darkSquareStyle: { backgroundColor: "#6d8364" },
                  lightSquareStyle: { backgroundColor: "#e8e4d9" },
                  boardStyle: {
                    borderRadius: "6px",
                    overflow: "hidden",
                    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.35)",
                  },
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-sm">
            <div className="flex items-center gap-2 truncate">
              <span className="font-medium text-[var(--fg)]">{bottomPlayer.name}</span>
              {bottomPlayer.elo && (
                <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                  ({bottomPlayer.elo})
                </span>
              )}
            </div>
            {bottomPlayer.accuracy !== null && (
              <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                {bottomPlayer.accuracy.toFixed(1)}%
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
            <div className="flex items-center gap-1">
              <NavButton
                label="First move"
                disabled={activePly === 0}
                onClick={() => setActivePly(0)}
              >
                <path d="M7 6v12M17 6l-7 6 7 6V6z" />
              </NavButton>
              <NavButton
                label="Previous move"
                disabled={activePly === 0}
                onClick={() => setActivePly((p) => clampPly(p - 1))}
              >
                <path d="M15 6l-6 6 6 6" />
              </NavButton>
              <NavButton
                label="Next move"
                disabled={activePly >= totalPlies}
                onClick={() => setActivePly((p) => clampPly(p + 1))}
              >
                <path d="M9 6l6 6-6 6" />
              </NavButton>
              <NavButton
                label="Last move"
                disabled={activePly >= totalPlies}
                onClick={() => setActivePly(totalPlies)}
              >
                <path d="M17 6v12M7 6l7 6-7 6V6z" />
              </NavButton>
            </div>

            <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
              {activePly} / {totalPlies}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowBestArrow((v) => !v)}
                className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                  showBestArrow
                    ? "border-[var(--accent)]/50 bg-[var(--accent)]/15 text-[var(--fg)]"
                    : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                Best arrow
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="rounded border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:border-[#3e4654] hover:text-[var(--fg)]"
              >
                Flip
              </button>
            </div>
          </div>

          {review && (
            <EvalTimeline
              startingEval={review.startingEval}
              moves={review.moves}
              activePly={activePly}
              onSelectPly={setActivePly}
            />
          )}
        </div>

        <aside className="flex flex-col gap-3">
          <nav
            aria-label="Review workspace tabs"
            className="grid grid-cols-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-medium"
          >
            <TabButton
              active={activeTab === "review"}
              onClick={() => setActiveTab("review")}
            >
              Review
            </TabButton>
            <TabButton
              active={activeTab === "paste"}
              onClick={() => setActiveTab("paste")}
            >
              Paste PGN
            </TabButton>
            <TabButton
              active={activeTab === "saved"}
              onClick={() => setActiveTab("saved")}
            >
              Saved ({savedReviews.length})
            </TabButton>
          </nav>

          {activeTab === "paste" && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <PgnInputPanel
                pgnText={pgnText}
                error={error}
                isAnalyzing={isAnalyzing}
                onChangePgn={setPgnText}
                onStartReview={handleStartReview}
              />
            </div>
          )}

          {activeTab === "saved" && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <SavedReviewsPanel
                reviews={savedReviews}
                activeReviewId={review?.id ?? null}
                onOpenReview={handleOpenSaved}
                onDeleteReview={handleDeleteSaved}
              />
            </div>
          )}

          {activeTab === "review" && (
            <div className="flex flex-col gap-3">
              {error && (
                <p
                  role="alert"
                  className="rounded-md border border-[#f87171]/40 bg-[#f87171]/12 px-3 py-2 text-xs text-[#fca5a5]"
                >
                  {error}
                </p>
              )}

              <EngineLinesPanel
                activePly={activePly}
                activeMove={activeMove}
                startingEval={review?.startingEval ?? null}
                isAnalyzing={isAnalyzing}
              />

              {review && <SummaryStrip review={review} />}

              <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
                  <span className="font-medium text-[var(--fg)]">Moves</span>
                  <span>Arrow keys &larr; &rarr;</span>
                </div>
                <MoveList
                  moves={review?.moves ?? []}
                  activePly={activePly}
                  onSelectPly={setActivePly}
                />
              </section>
            </div>
          )}
        </aside>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[var(--muted)] sm:px-6">
          <span>
            Engine:{" "}
            <a
              href="https://github.com/official-stockfish/Stockfish"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--accent)]"
            >
              Stockfish 19
            </a>{" "}
            via{" "}
            <a
              href="https://github.com/nmrugg/stockfish.js"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--accent)]"
            >
              stockfish.js
            </a>{" "}
            (
            <a
              href="https://github.com/official-stockfish/Stockfish/blob/master/Copying.txt"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--accent)]"
            >
              GPL-3.0 License
            </a>
            )
          </span>
          <span>
            Openings:{" "}
            <a
              href="https://github.com/lichess-org/chess-openings"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--accent)]"
            >
              Lichess Chess Openings (CC0)
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-2.5 py-1.5 transition-colors ${
        active
          ? "bg-[#252a33] text-[var(--fg)]"
          : "text-[var(--muted)] hover:text-[var(--fg)]"
      }`}
    >
      {children}
    </button>
  );
}

function NavButton({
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
      className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border)] bg-[#14171c] text-[var(--fg)] transition-colors hover:border-[#3e4654] disabled:cursor-not-allowed disabled:opacity-40"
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
