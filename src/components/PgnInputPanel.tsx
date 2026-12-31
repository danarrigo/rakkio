"use client";

import { useMemo } from "react";
import { parsePgnGame, SAMPLE_PGN } from "@/lib/pgn";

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
  const preview = useMemo(() => {
    if (!pgnText.trim()) return null;
    try {
      const parsed = parsePgnGame(pgnText);
      return {
        players: `${parsed.metadata.white} vs ${parsed.metadata.black}`,
        moves: Math.ceil(parsed.moves.length / 2),
        result: parsed.metadata.result,
      };
    } catch {
      return null;
    }
  }, [pgnText]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onStartReview(pgnText);
      }}
      className="flex flex-col gap-3.5 p-5 lg:min-h-0 lg:flex-1"
    >
      <div className="flex items-center justify-between">
        <label
          htmlFor="pgn-input"
          className="text-sm font-semibold tracking-tight text-ivory"
        >
          Paste PGN
        </label>
        {pgnText.length > 0 && (
          <button
            type="button"
            onClick={() => onChangePgn("")}
            className="text-xs text-subtle transition-colors hover:text-ivory"
          >
            Clear
          </button>
        )}
      </div>

      <textarea
        id="pgn-input"
        value={pgnText}
        onChange={(e) => onChangePgn(e.target.value)}
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby={error ? "pgn-error" : undefined}
        placeholder={"1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ..."}
        className="min-h-52 w-full resize-none rounded-lg border border-seam bg-inset/70 p-3.5 font-mono text-xs leading-relaxed text-ivory tabular-nums placeholder:text-subtle focus:border-control focus:bg-panel focus:outline-none lg:min-h-40 lg:flex-1"
      />

      {preview && !error && (
        <div className="flex items-center justify-between gap-2 rounded-md bg-inset px-3 py-2 text-xs">
          <span className="truncate font-medium text-ivory">{preview.players}</span>
          <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
            {preview.moves}m · {preview.result}
          </span>
        </div>
      )}

      {error && (
        <p id="pgn-error" role="alert" className="text-xs leading-snug text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={pgnText.trim().length === 0}
          className="h-10 rounded-lg bg-accent text-[13px] font-medium text-ink transition-colors hover:bg-[#27272a] disabled:cursor-not-allowed disabled:opacity-30"
        >
          {isAnalyzing ? "Restart review" : "Review game"}
        </button>

        <button
          type="button"
          onClick={() => {
            onChangePgn(SAMPLE_PGN);
            onStartReview(SAMPLE_PGN);
          }}
          className="h-9 rounded-lg border border-seam text-xs font-medium text-muted transition-colors hover:border-control hover:bg-inset hover:text-ivory"
        >
          Try sample game (Opera Game)
        </button>
      </div>
    </form>
  );
}
