"use client";

import { SAMPLE_PGN } from "@/lib/pgn";
import { ErrorNote } from "./ErrorNote";

interface PgnInputPanelProps {
  pgnText: string;
  error: string | null;
  isAnalyzing: boolean;
  onChangePgn: (value: string) => void;
  onStartReview: (pgn: string) => void;
}

const TEXT_BUTTON =
  "min-h-9 rounded px-1 text-sm font-medium text-walnut underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-walnut";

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
      className="flex flex-col"
    >
      <h2 className="font-serif text-3xl font-medium leading-tight tracking-[-0.01em] text-balance">
        Go back over a finished game
      </h2>
      <p className="mt-2 max-w-[52ch] leading-relaxed text-muted">
        Paste the PGN and Stockfish 19 lite will label every move and show the three
        lines it preferred. It all runs in your browser.
      </p>

      <div className="mt-6 flex items-center justify-between gap-3">
        <label htmlFor="pgn-input" className="text-sm font-semibold">
          Game PGN
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangePgn(SAMPLE_PGN)}
            className={TEXT_BUTTON}
          >
            Load sample game
          </button>
          {pgnText.trim().length > 0 && (
            <button type="button" onClick={() => onChangePgn("")} className={TEXT_BUTTON}>
              Clear
            </button>
          )}
        </div>
      </div>

      <textarea
        id="pgn-input"
        value={pgnText}
        onChange={(e) => onChangePgn(e.target.value)}
        rows={12}
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby={error ? "pgn-error" : undefined}
        placeholder={'[White "Player 1"]\n[Black "Player 2"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ...'}
        className="mt-1.5 w-full resize-y rounded-md border border-line-strong bg-ivory p-3.5 font-mono text-base leading-relaxed tabular-nums placeholder:text-muted aria-invalid:border-danger sm:text-[13px]"
      />

      {error && (
        <div className="mt-3">
          <ErrorNote id="pgn-error" message={error} />
        </div>
      )}

      <button
        type="submit"
        className="mt-4 min-h-11 rounded-md bg-walnut px-6 font-semibold text-ivory transition-colors hover:bg-walnut-deep sm:self-start"
      >
        {isAnalyzing ? "Restart review" : "Review game"}
      </button>
    </form>
  );
}
