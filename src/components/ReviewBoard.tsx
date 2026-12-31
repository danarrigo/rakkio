"use client";

import { Chessboard } from "react-chessboard";
import type { Arrow } from "react-chessboard";

interface ReviewBoardProps {
  fen: string;
  flipped: boolean;
  arrows: Arrow[];
  squareStyles: Record<string, React.CSSProperties>;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

export function ReviewBoard({ fen, flipped, arrows, squareStyles }: ReviewBoardProps) {
  const files = flipped ? [...FILES].reverse() : FILES;
  const ranks = flipped ? [...RANKS].reverse() : RANKS;

  return (
    <div className="wood-frame grid min-w-0 flex-1 grid-cols-[1.125rem_minmax(0,1fr)_0.5rem] grid-rows-[0.5rem_auto_1.125rem] rounded-md text-[11px] font-semibold leading-none text-[#f3dfbd] select-none sm:grid-cols-[1.5rem_minmax(0,1fr)_0.75rem] sm:grid-rows-[0.75rem_auto_1.5rem] sm:text-xs">
      <div aria-hidden="true" className="col-start-1 row-start-2 grid grid-rows-8">
        {ranks.map((rank) => (
          <span key={rank} className="flex items-center justify-center">
            {rank}
          </span>
        ))}
      </div>
      <div className="col-start-2 row-start-2 outline outline-1 outline-[#2a170b]">
        <Chessboard
          options={{
            id: "rakkio-board",
            position: fen,
            boardOrientation: flipped ? "black" : "white",
            allowDragging: false,
            showNotation: false,
            animationDurationInMs: 160,
            arrows,
            squareStyles,
            darkSquareStyle: { backgroundColor: "#a06f4a" },
            lightSquareStyle: { backgroundColor: "#eedcbc" },
          }}
        />
      </div>
      <div aria-hidden="true" className="col-start-2 row-start-3 grid grid-cols-8">
        {files.map((file) => (
          <span key={file} className="flex items-center justify-center">
            {file}
          </span>
        ))}
      </div>
    </div>
  );
}
