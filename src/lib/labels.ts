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
    color: "#8a6330",
    bgClass: "bg-[#efe0c4]",
    textClass: "text-[#64451b]",
    borderClass: "border-[#d3b98b]",
  },
  best: {
    label: "best",
    display: "Best",
    short: "BEST",
    color: "#2c7a47",
    bgClass: "bg-[#d6e9d5]",
    textClass: "text-[#1b5230]",
    borderClass: "border-[#9fc7a3]",
  },
  great: {
    label: "great",
    display: "Great",
    short: "GRT",
    color: "#2b6a9e",
    bgClass: "bg-[#d8e6f2]",
    textClass: "text-[#1b4a74]",
    borderClass: "border-[#a3c1da]",
  },
  good: {
    label: "good",
    display: "Good",
    short: "GOOD",
    color: "#6d8128",
    bgClass: "bg-[#e8edcb]",
    textClass: "text-[#46561a]",
    borderClass: "border-[#c3cd92]",
  },
  meh: {
    label: "meh",
    display: "Meh",
    short: "MEH",
    color: "#b08400",
    bgClass: "bg-[#f8e7a8]",
    textClass: "text-[#654a00]",
    borderClass: "border-[#dcc067]",
  },
  bad: {
    label: "bad",
    display: "Bad",
    short: "BAD",
    color: "#c75a16",
    bgClass: "bg-[#fad9bd]",
    textClass: "text-[#833507]",
    borderClass: "border-[#e8ad7e]",
  },
  blunder: {
    label: "blunder",
    display: "Blunder",
    short: "??",
    color: "#a8261c",
    bgClass: "bg-[#a8261c]",
    textClass: "text-[#ffffff]",
    borderClass: "border-[#a8261c]",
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
