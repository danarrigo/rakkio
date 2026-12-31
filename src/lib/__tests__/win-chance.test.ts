import { describe, expect, it } from "vitest";
import {
  classifyMove,
  computeReviewSummary,
  formatScore,
  isBigMoment,
  scoreToWinChanceWhite,
  winChanceForSide,
} from "@/lib/win-chance";
import { parsePgnGame } from "@/lib/pgn";

describe("scoreToWinChanceWhite", () => {
  it("returns 50 for equal centipawn score", () => {
    expect(scoreToWinChanceWhite({ type: "cp", value: 0 })).toBeCloseTo(50, 5);
  });

  it("is symmetric around 50 for opposite centipawn scores", () => {
    const pos = scoreToWinChanceWhite({ type: "cp", value: 250 });
    const neg = scoreToWinChanceWhite({ type: "cp", value: -250 });
    expect(pos).toBeGreaterThan(70);
    expect(pos + neg).toBeCloseTo(100, 5);
  });

  it("maps forced mate to 100 or 0", () => {
    expect(scoreToWinChanceWhite({ type: "mate", value: 3 })).toBe(100);
    expect(scoreToWinChanceWhite({ type: "mate", value: -2 })).toBe(0);
  });
});

describe("winChanceForSide", () => {
  it("inverts win chance for black", () => {
    expect(winChanceForSide(68, "w")).toBe(68);
    expect(winChanceForSide(68, "b")).toBe(32);
  });
});

describe("classifyMove", () => {
  it("labels book moves regardless of small eval change", () => {
    const res = classifyMove({
      winChanceBefore: 52,
      winChanceAfter: 49,
      isBook: true,
      isBestMove: false,
    });
    expect(res.label).toBe("book");
  });

  it("labels matching engine best move as best with 0 loss", () => {
    const res = classifyMove({
      winChanceBefore: 60,
      winChanceAfter: 58.5,
      isBook: false,
      isBestMove: true,
    });
    expect(res).toEqual({ label: "best", winChanceLost: 0 });
  });

  it("follows exact point-loss thresholds", () => {
    const check = (loss: number) =>
      classifyMove({
        winChanceBefore: 60,
        winChanceAfter: 60 - loss,
        isBook: false,
        isBestMove: false,
      }).label;

    expect(check(0)).toBe("best");
    expect(check(0.5)).toBe("great");
    expect(check(2)).toBe("great");
    expect(check(2.1)).toBe("good");
    expect(check(5)).toBe("good");
    expect(check(5.1)).toBe("meh");
    expect(check(10)).toBe("meh");
    expect(check(10.1)).toBe("bad");
    expect(check(20)).toBe("bad");
    expect(check(20.1)).toBe("blunder");
    expect(check(45)).toBe("blunder");
  });
});

describe("formatScore and isBigMoment", () => {
  it("formats centipawns and mates", () => {
    expect(formatScore({ type: "cp", value: 145 })).toBe("+1.5");
    expect(formatScore({ type: "cp", value: -35 })).toBe("-0.4");
    expect(formatScore({ type: "cp", value: 0 })).toBe("0.0");
    expect(formatScore({ type: "mate", value: 4 })).toBe("+M4");
    expect(formatScore({ type: "mate", value: -1 })).toBe("-M1");
  });

  it("marks only bad and blunder as big moments", () => {
    expect(isBigMoment("blunder")).toBe(true);
    expect(isBigMoment("bad")).toBe(true);
    expect(isBigMoment("meh")).toBe(false);
    expect(isBigMoment("best")).toBe(false);
    expect(isBigMoment(null)).toBe(false);
  });
});

describe("computeReviewSummary", () => {
  it("aggregates counts and accuracy per side", () => {
    const parsed = parsePgnGame("1. e4 e5 2. Nf3 Nc6");
    parsed.moves[0].label = "book";
    parsed.moves[0].winChanceLost = 0;
    parsed.moves[1].label = "book";
    parsed.moves[1].winChanceLost = 0;
    parsed.moves[2].label = "best";
    parsed.moves[2].winChanceLost = 0;
    parsed.moves[3].label = "blunder";
    parsed.moves[3].winChanceLost = 30;

    const summary = computeReviewSummary(parsed.moves);
    expect(summary.white.counts.book).toBe(1);
    expect(summary.white.counts.best).toBe(1);
    expect(summary.white.accuracy).toBe(100);
    expect(summary.black.counts.book).toBe(1);
    expect(summary.black.counts.blunder).toBe(1);
    expect(summary.black.accuracy).not.toBeNull();
    expect(summary.black.accuracy!).toBeLessThan(80);
  });
});
