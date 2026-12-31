"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Arrow } from "react-chessboard";
import { parsePgnGame, SAMPLE_PGN, STANDARD_START_FEN } from "@/lib/pgn";
import { runGameReview } from "@/lib/review-runner";
import { StockfishWorkerClient } from "@/lib/stockfish-client";
import { deleteReview, listReviews, saveReview } from "@/lib/storage";
import type { GameReview } from "@/lib/types";
import { EngineLinesPanel } from "./EngineLinesPanel";
import { EvalBar } from "./EvalBar";
import { EvalTimeline } from "./EvalTimeline";
import { ErrorNote } from "./ErrorNote";
import { Icon } from "./Icon";
import { MoveList } from "./MoveList";
import { PgnInputPanel } from "./PgnInputPanel";
import { ReviewBoard } from "./ReviewBoard";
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

  const handleChangePgn = useCallback((value: string) => {
    setPgnText(value);
    setError(null);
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
        color: "#14603a",
      },
    ];
  }, [activeMove, showBestArrow]);

  const squareStyles = useMemo<Record<string, React.CSSProperties>>(() => {
    if (!activeMove) return {};
    return {
      [activeMove.from]: { backgroundColor: "rgba(226, 178, 38, 0.5)" },
      [activeMove.to]: { backgroundColor: "rgba(226, 178, 38, 0.72)" },
    };
  }, [activeMove]);

  const whitePlayer: PlayerInfo = {
    side: "white",
    name: review?.metadata.white ?? "White",
    elo: review?.metadata.whiteElo,
    accuracy: review?.summary.white.accuracy ?? null,
  };
  const blackPlayer: PlayerInfo = {
    side: "black",
    name: review?.metadata.black ?? "Black",
    elo: review?.metadata.blackElo,
    accuracy: review?.summary.black.accuracy ?? null,
  };

  const isAnalyzing = progress !== null;
  const progressPct =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="relative border-b border-line">
        <div className="mx-auto flex h-15 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Icon name="rook" className="h-7 w-7 text-walnut" />
            <h1 className="font-serif text-[26px] font-semibold leading-none tracking-[-0.02em]">
              Rakkio
            </h1>
            {review?.metadata.opening && (
              <span className="ml-3 hidden truncate text-sm text-muted md:inline">
                {review.metadata.opening.eco} {review.metadata.opening.name}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isAnalyzing && (
              <div className="flex items-center gap-3 text-sm">
                <span className="tabular-nums">
                  <span className="hidden sm:inline">Analyzing </span>
                  {progress.completed}/{progress.total} ({progressPct}%)
                </span>
                <button type="button" onClick={stopAnalysis} className={QUIET_BUTTON}>
                  <Icon name="stop" />
                  Stop
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("paste")}
              className={`${QUIET_BUTTON} ${isAnalyzing ? "max-sm:hidden" : ""}`}
            >
              <Icon name="plus" />
              New review
            </button>
          </div>
        </div>
        {isAnalyzing && (
          <div
            role="progressbar"
            aria-label="Review progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
            className="absolute inset-x-0 -bottom-px h-[3px] bg-line"
          >
            <div
              className="h-full bg-walnut transition-[width] duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </header>

      <main className="mx-auto grid w-full max-w-[1240px] flex-1 grid-cols-1 items-start gap-8 px-4 py-5 sm:px-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,600px)_minmax(0,1fr)] xl:gap-12">
        <div className="mx-auto flex w-full max-w-[600px] min-w-0 flex-col">
          <PlayerRow player={flipped ? whitePlayer : blackPlayer} />

          <div className="my-2 flex items-stretch gap-2 sm:gap-2.5">
            <EvalBar evaluation={currentEval} flipped={flipped} />
            <ReviewBoard
              fen={currentFen}
              flipped={flipped}
              arrows={arrows}
              squareStyles={squareStyles}
            />
          </div>

          <PlayerRow player={flipped ? blackPlayer : whitePlayer} />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="-ml-2 flex items-center">
              <NavButton
                label="First move"
                icon="first"
                disabled={activePly === 0}
                onClick={() => setActivePly(0)}
              />
              <NavButton
                label="Previous move"
                icon="previous"
                disabled={activePly === 0}
                onClick={() => setActivePly((p) => clampPly(p - 1))}
              />
              <span className="min-w-14 text-center text-sm text-muted tabular-nums">
                {activePly} / {totalPlies}
              </span>
              <NavButton
                label="Next move"
                icon="next"
                disabled={activePly >= totalPlies}
                onClick={() => setActivePly((p) => clampPly(p + 1))}
              />
              <NavButton
                label="Last move"
                icon="last"
                disabled={activePly >= totalPlies}
                onClick={() => setActivePly(totalPlies)}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={showBestArrow}
                onClick={() => setShowBestArrow((v) => !v)}
                className={`${QUIET_BUTTON} aria-pressed:border-walnut aria-pressed:bg-[#e6d6bb]`}
              >
                <Icon name="arrow" className="h-4 w-4 max-sm:hidden" />
                Best arrow
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className={QUIET_BUTTON}
              >
                <Icon name="flip" className="h-4 w-4 max-sm:hidden" />
                Flip
              </button>
            </div>
          </div>

          {review && (
            <div className="mt-5">
              <EvalTimeline
                startingEval={review.startingEval}
                moves={review.moves}
                activePly={activePly}
                onSelectPly={setActivePly}
              />
            </div>
          )}
        </div>

        <aside className="mx-auto w-full max-w-[600px] min-w-0 rounded-lg border border-line bg-sheet lg:max-w-none">
          <nav
            aria-label="Review workspace tabs"
            className="flex gap-6 border-b border-line px-4 sm:px-6"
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
            <div className="px-4 py-6 sm:px-6">
              <PgnInputPanel
                pgnText={pgnText}
                error={error}
                isAnalyzing={isAnalyzing}
                onChangePgn={handleChangePgn}
                onStartReview={handleStartReview}
              />
            </div>
          )}

          {activeTab === "saved" && (
            <div className="px-4 py-6 sm:px-6">
              <SavedReviewsPanel
                reviews={savedReviews}
                activeReviewId={review?.id ?? null}
                onOpenReview={handleOpenSaved}
                onDeleteReview={handleDeleteSaved}
              />
            </div>
          )}

          {activeTab === "review" && (
            <div className="divide-y divide-line px-4 sm:px-6 [&>*]:py-4">
              {error && (
                <div>
                  <ErrorNote message={error} />
                </div>
              )}

              {review || isAnalyzing ? (
                <>
                  <EngineLinesPanel
                    activePly={activePly}
                    activeMove={activeMove}
                    startingEval={review?.startingEval ?? null}
                    isAnalyzing={isAnalyzing}
                  />

                  {review && <SummaryStrip review={review} />}

                  <section aria-label="Moves">
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <h2 className="font-serif text-lg font-semibold leading-tight">
                        Moves
                      </h2>
                      <span className="hidden text-sm text-muted lg:inline">
                        &larr; &rarr; to step, F to flip
                      </span>
                    </div>
                    <MoveList
                      moves={review?.moves ?? []}
                      activePly={activePly}
                      onSelectPly={setActivePly}
                    />
                  </section>
                </>
              ) : (
                <div>
                  <h2 className="mt-2 font-serif text-2xl font-medium">
                    No game on the board
                  </h2>
                  <p className="mt-2 max-w-[48ch] leading-relaxed text-muted">
                    Paste a PGN or open a saved review to see its moves, labels and
                    engine lines here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("paste")}
                    className="mt-4 mb-2 min-h-11 rounded-md bg-walnut px-6 font-semibold text-ivory transition-colors hover:bg-walnut-deep"
                  >
                    Paste a PGN
                  </button>
                </div>
              )}
            </div>
          )}
        </aside>
      </main>

      <footer className="mt-6 border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-sm text-muted sm:px-6">
          <span>
            Engine:{" "}
            <FooterLink href="https://github.com/official-stockfish/Stockfish">
              Stockfish 19
            </FooterLink>{" "}
            via{" "}
            <FooterLink href="https://github.com/nmrugg/stockfish.js">
              stockfish.js
            </FooterLink>{" "}
            (
            <FooterLink href="https://github.com/official-stockfish/Stockfish/blob/master/Copying.txt">
              GPL-3.0 License
            </FooterLink>
            )
          </span>
          <span>
            Openings:{" "}
            <FooterLink href="https://github.com/lichess-org/chess-openings">
              Lichess Chess Openings (CC0)
            </FooterLink>
          </span>
        </div>
      </footer>
    </div>
  );
}

const QUIET_BUTTON =
  "inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm font-medium transition-colors hover:border-walnut hover:bg-sunk";

interface PlayerInfo {
  side: "white" | "black";
  name: string;
  elo?: string;
  accuracy: number | null;
}

function PlayerRow({ player }: { player: PlayerInfo }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={`h-3 w-3 shrink-0 rounded-full border border-espresso ${
            player.side === "white" ? "bg-ivory" : "bg-espresso"
          }`}
        />
        <span className="truncate font-semibold">{player.name}</span>
        {player.elo && (
          <span className="text-sm text-muted tabular-nums">{player.elo}</span>
        )}
      </div>
      {player.accuracy !== null && (
        <span className="shrink-0 text-sm text-muted tabular-nums">
          <span className="font-semibold text-ink">{player.accuracy.toFixed(1)}%</span>{" "}
          accuracy
        </span>
      )}
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-walnut hover:decoration-walnut"
    >
      {children}
    </a>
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
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      className={`-mb-px min-h-12 border-b-2 text-[15px] tabular-nums transition-colors ${
        active
          ? "border-walnut font-semibold text-ink"
          : "border-transparent font-medium text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function NavButton({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: "first" | "previous" | "next" | "last";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-10 w-9 items-center justify-center rounded-md transition-colors hover:bg-sunk disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent sm:w-10"
    >
      <Icon name={icon} className="h-5 w-5" />
    </button>
  );
}
