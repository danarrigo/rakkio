"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parsePgnGame } from "@/lib/pgn";
import { runGameReview } from "@/lib/review-runner";
import { StockfishWorkerClient } from "@/lib/stockfish-client";
import { deleteReview, listReviews, saveReview } from "@/lib/storage";
import type { GameReview } from "@/lib/types";
import { BoardStage } from "./BoardStage";
import { EngineCredits } from "./EngineCredits";
import { EngineLinesPanel } from "./EngineLinesPanel";
import { MoveList } from "./MoveList";
import { MoveVerdict } from "./MoveVerdict";
import { PgnInputPanel } from "./PgnInputPanel";
import { SavedReviewsPanel } from "./SavedReviewsPanel";
import { SummaryStrip } from "./SummaryStrip";

type SideTab = "review" | "paste" | "saved";

export function RakkioApp() {
  const [pgnText, setPgnText] = useState("");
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
      } else if ((e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey) {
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

  const handleChangePgn = useCallback((value: string) => {
    setPgnText(value);
    setError(null);
  }, []);

  const handleStartReview = useCallback(async (rawPgn: string) => {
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
  }, []);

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

  const isAnalyzing = progress !== null;
  const analyzedPlies = progress ? Math.max(0, progress.completed - 1) : 0;
  const pliesToAnalyze = progress ? progress.total - 1 : 0;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:flex-row lg:overflow-hidden">
      <BoardStage
        review={review}
        activeMove={activeMove}
        activePly={activePly}
        flipped={flipped}
        showBestArrow={showBestArrow}
        onSelectPly={setActivePly}
        onFlip={() => setFlipped((prev) => !prev)}
        onToggleBestArrow={() => setShowBestArrow((prev) => !prev)}
      />

      <aside
        aria-label="Review tools"
        className="flex flex-1 flex-col border-t border-seam bg-panel lg:h-full lg:w-[384px] lg:flex-none lg:border-t-0 lg:border-l"
      >
        <header className="relative shrink-0 border-b border-seam px-5 pt-4 pb-3.5">
          <div className="flex items-center justify-between gap-2.5">
            <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-ivory">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-ivory"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 21h10M9 18l1-7h4l1 7M8 7h8l-1 4H9L8 7zM8 7V3h2.5v2h3V3H16v4" />
              </svg>
              Rakkio
            </span>
            {isAnalyzing && (
              <span className="flex shrink-0 items-center gap-2 text-xs text-muted">
                <span className="font-mono text-ivory tabular-nums">
                  {analyzedPlies}/{pliesToAnalyze}
                </span>
                <button
                  type="button"
                  onClick={stopAnalysis}
                  className="rounded px-1.5 py-0.5 text-xs text-muted transition-colors hover:bg-lifted hover:text-ivory"
                >
                  Stop
                </button>
              </span>
            )}
          </div>

          <nav
            aria-label="Review workspace"
            className="mt-3 grid grid-cols-3 rounded-lg bg-inset p-1 text-xs font-medium ring-1 ring-seam"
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
              Import
            </TabButton>
            <TabButton
              active={activeTab === "saved"}
              onClick={() => setActiveTab("saved")}
            >
              Saved{savedReviews.length > 0 ? ` (${savedReviews.length})` : ""}
            </TabButton>
          </nav>

          {isAnalyzing && (
            <div
              role="progressbar"
              aria-label="Stockfish analysis"
              aria-valuemin={0}
              aria-valuemax={pliesToAnalyze}
              aria-valuenow={analyzedPlies}
              className="absolute inset-x-0 -bottom-px h-[1.5px] overflow-hidden"
            >
              <div
                className="h-full origin-left bg-ivory transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${analyzedPlies / pliesToAnalyze})` }}
              />
            </div>
          )}
        </header>

        <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto">
          {activeTab === "paste" && (
            <PgnInputPanel
              pgnText={pgnText}
              error={error}
              isAnalyzing={isAnalyzing}
              onChangePgn={handleChangePgn}
              onStartReview={handleStartReview}
            />
          )}

          {activeTab === "saved" && (
            <SavedReviewsPanel
              reviews={savedReviews}
              activeReviewId={review?.id ?? null}
              onOpenReview={handleOpenSaved}
              onDeleteReview={handleDeleteSaved}
            />
          )}

          {activeTab === "review" && (
            <div className="flex flex-col divide-y divide-seam lg:min-h-0 lg:flex-1">
              {error && (
                <p role="alert" className="px-5 py-3 text-xs text-danger">
                  {error}
                </p>
              )}
              {review ? (
                <>
                  <div>
                    <MoveVerdict
                      activeMove={activeMove}
                      startingEval={review.startingEval}
                      gameOpening={review.metadata.opening}
                      isAnalyzing={isAnalyzing}
                    />
                    <EngineLinesPanel
                      activeMove={activeMove}
                      startingEval={review.startingEval}
                      isAnalyzing={isAnalyzing}
                    />
                  </div>
                  <SummaryStrip review={review} />
                  <MoveList
                    moves={review.moves}
                    activePly={activePly}
                    onSelectPly={setActivePly}
                  />
                </>
              ) : (
                <div className="px-5 py-8">
                  <h2 className="text-sm font-medium text-ivory">
                    {isAnalyzing ? "Starting Stockfish..." : "No game loaded"}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {isAnalyzing
                      ? "First scores appear in a few seconds."
                      : "Import a PGN or open a saved game to start reviewing."}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <EngineCredits />
      </aside>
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
      aria-pressed={active}
      onClick={onClick}
      className={`h-7 rounded-md transition-colors ${
        active
          ? "bg-panel text-ivory shadow-xs ring-1 ring-black/[0.08]"
          : "text-muted hover:text-ivory"
      }`}
    >
      {children}
    </button>
  );
}
