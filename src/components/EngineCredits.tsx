const CREDITS = [
  ["Stockfish 19", "https://github.com/official-stockfish/Stockfish"],
  ["stockfish.js", "https://github.com/nmrugg/stockfish.js"],
  [
    "GPL-3.0",
    "https://github.com/official-stockfish/Stockfish/blob/master/Copying.txt",
  ],
  ["Lichess openings CC0", "https://github.com/lichess-org/chess-openings"],
];

export function EngineCredits() {
  return (
    <footer className="flex h-10 shrink-0 items-center justify-between gap-2 border-t border-seam px-5 text-[11px] max-[359px]:gap-1 max-[359px]:px-2 max-[359px]:text-[10px] whitespace-nowrap text-muted">
      {CREDITS.map(([label, href]) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="py-1 underline decoration-control underline-offset-4 hover:text-ivory"
        >
          {label}
        </a>
      ))}
    </footer>
  );
}
