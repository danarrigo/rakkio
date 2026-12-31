const CREDITS = [
  ["Stockfish 19", "https://github.com/official-stockfish/Stockfish"],
  ["GPL-3.0", "https://github.com/official-stockfish/Stockfish/blob/master/Copying.txt"],
  ["stockfish.js", "https://github.com/nmrugg/stockfish.js"],
  ["Lichess CC0", "https://github.com/lichess-org/chess-openings"],
];

export function EngineCredits() {
  return (
    <footer className="flex h-9 shrink-0 items-center justify-center gap-2 border-t border-seam px-4 text-[11px] whitespace-nowrap text-subtle">
      {CREDITS.map(([label, href], index) => (
        <span key={href} className="inline-flex items-center gap-2">
          {index > 0 && <span aria-hidden="true">·</span>}
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-ivory"
          >
            {label}
          </a>
        </span>
      ))}
    </footer>
  );
}
