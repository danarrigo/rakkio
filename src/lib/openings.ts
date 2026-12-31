import openingsRaw from "@/data/openings.json";
import type { OpeningInfo } from "./types";

const openingsMap = openingsRaw as Record<string, string[]>;

let cachedPrefixes: Set<string> | null = null;

function getBookPrefixes(): Set<string> {
  if (cachedPrefixes) return cachedPrefixes;
  const prefixes = new Set<string>();
  for (const sequence of Object.keys(openingsMap)) {
    const tokens = sequence.split(" ");
    let acc = "";
    for (let i = 0; i < tokens.length; i++) {
      acc = i === 0 ? tokens[i] : `${acc} ${tokens[i]}`;
      prefixes.add(acc);
    }
  }
  cachedPrefixes = prefixes;
  return prefixes;
}

export interface BookMatchResult {
  bookPlies: number;
  opening?: OpeningInfo;
  openingByPly: Map<number, OpeningInfo>;
}

export function matchOpeningBook(sanMoves: string[]): BookMatchResult {
  const prefixes = getBookPrefixes();
  const openingByPly = new Map<number, OpeningInfo>();
  let bookPlies = 0;
  let lastOpening: OpeningInfo | undefined;
  let acc = "";

  for (let i = 0; i < sanMoves.length; i++) {
    acc = i === 0 ? sanMoves[i] : `${acc} ${sanMoves[i]}`;
    if (!prefixes.has(acc)) {
      break;
    }

    bookPlies = i + 1;
    const exact = openingsMap[acc];
    if (exact) {
      lastOpening = { eco: exact[0], name: exact[1] };
    }
    if (lastOpening) {
      openingByPly.set(i + 1, lastOpening);
    }
  }

  return {
    bookPlies,
    opening: lastOpening,
    openingByPly,
  };
}
