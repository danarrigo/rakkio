import type { MoveLabel } from "./types";

export interface LabelMeta {
  label: MoveLabel;
  display: string;
  short: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export const LABEL_META: Record<MoveLabel, LabelMeta> = {
  book: {
    label: "book",
    display: "Book",
    short: "BK",
    color: "#c49a6c",
    bgClass: "bg-[#c49a6c]/15",
    textClass: "text-[#dfc19e]",
    borderClass: "border-[#c49a6c]/35",
  },
  best: {
    label: "best",
    display: "Best",
    short: "BEST",
    color: "#4ade80",
    bgClass: "bg-[#4ade80]/15",
    textClass: "text-[#7eeea7]",
    borderClass: "border-[#4ade80]/35",
  },
  great: {
    label: "great",
    display: "Great",
    short: "GRT",
    color: "#60a5fa",
    bgClass: "bg-[#60a5fa]/15",
    textClass: "text-[#93c5fd]",
    borderClass: "border-[#60a5fa]/35",
  },
  good: {
    label: "good",
    display: "Good",
    short: "GOOD",
    color: "#86efac",
    bgClass: "bg-[#86efac]/12",
    textClass: "text-[#a7f3c0]",
    borderClass: "border-[#86efac]/25",
  },
  meh: {
    label: "meh",
    display: "Meh",
    short: "MEH",
    color: "#facc15",
    bgClass: "bg-[#facc15]/15",
    textClass: "text-[#fde047]",
    borderClass: "border-[#facc15]/35",
  },
  bad: {
    label: "bad",
    display: "Bad",
    short: "BAD",
    color: "#fb923c",
    bgClass: "bg-[#fb923c]/16",
    textClass: "text-[#fdba74]",
    borderClass: "border-[#fb923c]/40",
  },
  blunder: {
    label: "blunder",
    display: "Blunder",
    short: "??",
    color: "#f87171",
    bgClass: "bg-[#f87171]/18",
    textClass: "text-[#fca5a5]",
    borderClass: "border-[#f87171]/45",
  },
};

export const LABEL_ORDER: MoveLabel[] = [
  "book",
  "best",
  "great",
  "good",
  "meh",
  "bad",
  "blunder",
];
