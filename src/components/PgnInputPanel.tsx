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
      className="flex flex-col gap-3 p-5 lg:min-h-0 lg:flex-1"
    >
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <label htmlFor="pgn-input" className="text-sm font-medium">
          Game PGN
        </label>
        <div className="flex items-center gap-4 text-muted">
          <button
            type="button"
            onClick={() => onChangePgn(SAMPLE_PGN)}
            className="py-1 underline decoration-control underline-offset-4 hover:text-ivory"
          >
            Load sample game
          </button>
          <button
            type="button"
            disabled={pgnText.length === 0}
            onClick={() => onChangePgn("")}
            className="py-1 underline decoration-control underline-offset-4 hover:text-ivory disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      <textarea
        id="pgn-input"
        value={pgnText}
        onChange={(e) => onChangePgn(e.target.value)}
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby={error ? "pgn-error" : undefined}
        placeholder={'[White "Player 1"]\n[Black "Player 2"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ...'}
        className="min-h-60 w-full resize-none rounded border border-seam bg-stage p-3 font-mono text-base leading-relaxed tabular-nums placeholder:text-muted focus-visible:outline-offset-0 lg:min-h-32 lg:flex-1 lg:text-[13px]"
      />

      {error && (
        <p id="pgn-error" role="alert" className="text-[13px] leading-snug text-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="h-11 shrink-0 rounded bg-gold text-sm font-semibold text-ink transition-colors hover:bg-gold-hover"
      >
        {isAnalyzing ? "Restart review" : "Review game"}
      </button>
      <p className="text-xs text-muted">
        Stockfish 19 lite runs in your browser. Finished reviews are saved here.
      </p>
    </form>
  );
}
