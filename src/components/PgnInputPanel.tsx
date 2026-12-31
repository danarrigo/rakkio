"use client";

import { SAMPLE_PGN } from "@/lib/pgn";

interface PgnInputPanelProps {
  pgnText: string;
  error: string | null;
  isAnalyzing: boolean;
  onChangePgn: (value: string) => void;
  onStartReview: (pgn: string) => void;
}

export function PgnInputPanel({
  pgnText,
  error,
  isAnalyzing,
  onChangePgn,
  onStartReview,
}: PgnInputPanelProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onStartReview(pgnText);
      }}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="pgn-input" className="text-sm font-medium text-[var(--fg)]">
          Paste PGN
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangePgn(SAMPLE_PGN)}
            className="text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Load sample game
          </button>
          {pgnText.trim().length > 0 && (
            <button
              type="button"
              onClick={() => onChangePgn("")}
              className="text-xs text-[var(--muted)] hover:text-[var(--fg)]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <textarea
        id="pgn-input"
        value={pgnText}
        onChange={(e) => onChangePgn(e.target.value)}
        rows={11}
        spellCheck={false}
        placeholder={'[White "Player 1"]\n[Black "Player 2"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ...'}
        className="w-full resize-y rounded-lg border border-[var(--border)] bg-[#14171c] p-3 font-mono text-xs leading-relaxed text-[var(--fg)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
      />

      {error && (
        <p
          role="alert"
          className="rounded-md border border-[#f87171]/40 bg-[#f87171]/12 px-3 py-2 text-xs text-[#fca5a5]"
        >
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">
          Runs locally in your browser using Stockfish 19 lite.
        </p>
        <button
          type="submit"
          className="shrink-0 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[#111411] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {isAnalyzing ? "Restart review" : "Review game"}
        </button>
      </div>
    </form>
  );
}
