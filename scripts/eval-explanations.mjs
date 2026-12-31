import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const mapped = path.join(REPO_ROOT, "src", specifier.slice(2));
      const candidate = existsSync(mapped)
        ? mapped
        : existsSync(`${mapped}.ts`)
        ? `${mapped}.ts`
        : path.join(mapped, "index.ts");
      return nextResolve(pathToFileURL(candidate).href, context);
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !specifier.endsWith(".ts") &&
      !specifier.endsWith(".js") &&
      !specifier.endsWith(".mjs") &&
      !specifier.endsWith(".json")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const tsCandidate = path.resolve(parentDir, `${specifier}.ts`);
      if (existsSync(tsCandidate)) {
        return nextResolve(pathToFileURL(tsCandidate).href, context);
      }
      const indexCandidate = path.resolve(parentDir, specifier, "index.ts");
      if (existsSync(indexCandidate)) {
        return nextResolve(pathToFileURL(indexCandidate).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".json")) {
      return nextLoad(url, {
        ...context,
        importAttributes: { ...context.importAttributes, type: "json" },
      });
    }
    return nextLoad(url, context);
  },
});

const { parsePgnGame } = await import(
  pathToFileURL(path.join(REPO_ROOT, "src/lib/pgn.ts")).href
);
const { getTerminalPositionEval } = await import(
  pathToFileURL(path.join(REPO_ROOT, "src/lib/review-runner.ts")).href
);
const uci = await import(
  pathToFileURL(path.join(REPO_ROOT, "src/lib/uci.ts")).href
);
const { classifyMove, winChanceForSide } = await import(
  pathToFileURL(path.join(REPO_ROOT, "src/lib/win-chance.ts")).href
);
const { explainMove } = await import(
  pathToFileURL(path.join(REPO_ROOT, "src/lib/explain/index.ts")).href
);
const { NodeStockfishEngine } = await import(
  pathToFileURL(path.join(__dirname, "node-stockfish.mjs")).href
);

const fixturePath = path.join(__dirname, "fixtures/mistakes-100.json");
const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));

const parsedGames = new Map();
for (const game of fixture.games) {
  parsedGames.set(game.id, {
    meta: game,
    parsed: parsePgnGame(game.pgn),
  });
}

const engine = new NodeStockfishEngine(uci);
await engine.init();

const evalCache = new Map();

async function evalFen(fen) {
  if (evalCache.has(fen)) return evalCache.get(fen);
  const terminal = getTerminalPositionEval(fen);
  if (terminal) {
    evalCache.set(fen, terminal);
    return terminal;
  }
  const result = await engine.analyzePosition(fen, {
    depth: 13,
    movetimeMs: 320,
    multiPv: 3,
  });
  const safe = result ?? {
    depth: 0,
    score: { type: "cp", value: 0 },
    winChanceWhite: 50,
    lines: [],
  };
  evalCache.set(fen, safe);
  return safe;
}

const results = [];
const patternCounts = {};
const positionalThemeCounts = {};
const labelCounts = { meh: 0, bad: 0, blunder: 0 };
let followUpCount = 0;
let counterfactualChecked = 0;
let counterfactualPassed = 0;

const benchStart = Date.now();

try {
  for (let i = 0; i < fixture.mistakes.length; i++) {
    const item = fixture.mistakes[i];
    const entry = parsedGames.get(item.gameId);
    if (!entry) {
      throw new Error(`Missing game ${item.gameId} in fixture`);
    }
    const baseMove = entry.parsed.moves[item.ply - 1];
    if (!baseMove) {
      throw new Error(`Missing ply ${item.ply} in ${item.gameId}`);
    }

    const evalBefore = await evalFen(baseMove.fenBefore);
    const evalAfter = await evalFen(baseMove.fenAfter);
    const winChanceBefore = winChanceForSide(evalBefore.winChanceWhite, baseMove.color);
    const winChanceAfter = winChanceForSide(evalAfter.winChanceWhite, baseMove.color);
    const bestMoveUci = evalBefore.lines[0]?.bestMoveUci;
    const isBestMove = Boolean(bestMoveUci && bestMoveUci === baseMove.uci);
    const classified = classifyMove({
      winChanceBefore,
      winChanceAfter,
      isBook: false,
      isBestMove,
    });

    const effectiveLabel =
      classified.label === "meh" ||
      classified.label === "bad" ||
      classified.label === "blunder"
        ? classified.label
        : item.label;

    const analyzedMove = {
      ...baseMove,
      evalBefore,
      evalAfter,
      winChanceBefore,
      winChanceAfter,
      winChanceLost: classified.winChanceLost,
      label: effectiveLabel,
    };

    const t0 = Date.now();
    const facts = await explainMove(analyzedMove, engine, {
      moves: entry.parsed.moves,
    });
    const elapsedMs = Date.now() - t0;

    labelCounts[effectiveLabel] = (labelCounts[effectiveLabel] ?? 0) + 1;
    patternCounts[facts.pattern] = (patternCounts[facts.pattern] ?? 0) + 1;
    if (facts.positional) {
      const theme = facts.positional.theme;
      positionalThemeCounts[theme] = (positionalThemeCounts[theme] ?? 0) + 1;
    }
    if (facts.followUp) followUpCount += 1;
    if (facts.counterfactual) {
      counterfactualChecked += 1;
      if (facts.counterfactual.verified) counterfactualPassed += 1;
    }

    results.push({
      index: i + 1,
      gameId: item.gameId,
      move: `${baseMove.moveNumber}${baseMove.color === "w" ? "." : "..."} ${baseMove.san}`,
      label: effectiveLabel,
      pattern: facts.pattern,
      theme: facts.positional?.theme ?? null,
      verified: facts.verified,
      elapsedMs,
      sentence: facts.sentence,
      followUpSentence: facts.followUpSentence ?? null,
    });

    if ((i + 1) % 20 === 0 || i + 1 === fixture.mistakes.length) {
      console.log(
        `[${i + 1}/${fixture.mistakes.length}] ${item.gameId} ${baseMove.moveNumber}${
          baseMove.color === "w" ? "." : "..."
        }${baseMove.san} -> ${facts.pattern}${
          facts.positional ? `:${facts.positional.theme}` : ""
        } (${elapsedMs}ms)`
      );
    }
  }
} finally {
  engine.terminate();
}

const total = results.length;
const deeperCount = results.filter((r) => r.pattern !== "eval_swing").length;
const coveragePct = total > 0 ? (deeperCount / total) * 100 : 0;

const times = results.map((r) => r.elapsedMs).sort((a, b) => a - b);
const avgMs = times.reduce((sum, v) => sum + v, 0) / Math.max(1, times.length);
const p50Ms = times[Math.floor(times.length * 0.5)] ?? 0;
const p95Ms = times[Math.floor(times.length * 0.95)] ?? 0;
const maxMs = times[times.length - 1] ?? 0;

console.log("\n=== Rakkio Step 2 Explanation Benchmark (100 Real Mistakes) ===");
console.log(`Total mistakes evaluated: ${total}`);
console.log(`Total wall time: ${((Date.now() - benchStart) / 1000).toFixed(1)}s`);
console.log(
  `Labels: meh=${labelCounts.meh}, bad=${labelCounts.bad}, blunder=${labelCounts.blunder}`
);
console.log(
  `Deeper-reason coverage: ${deeperCount}/${total} (${coveragePct.toFixed(1)}%) [target >= 70%]`
);
console.log(
  `Explain runtime per mistake: avg=${avgMs.toFixed(0)}ms, p50=${p50Ms}ms, p95=${p95Ms}ms, max=${maxMs}ms [budget < 30000ms]`
);
console.log(
  `Counterfactual proofs: ${counterfactualPassed}/${counterfactualChecked} passed`
);
console.log(`Real-game follow-ups attached: ${followUpCount}/${total}`);
console.log("Pattern distribution:", JSON.stringify(patternCounts));
console.log("Positional themes:", JSON.stringify(positionalThemeCounts));

console.log("\n=== Sample Explanations ===");
const shownPatterns = new Set();
const samples = [];
for (const r of results) {
  const key = r.theme ? `${r.pattern}:${r.theme}` : r.pattern;
  if (!shownPatterns.has(key)) {
    shownPatterns.add(key);
    samples.push(r);
  }
}
for (const r of results) {
  if (samples.length >= 16) break;
  if (!samples.includes(r)) samples.push(r);
}

for (const s of samples) {
  const tag = s.theme ? `${s.pattern}:${s.theme}` : s.pattern;
  console.log(`- [${s.index}] ${s.gameId} ${s.move} (${s.label}, ${tag}, ${s.elapsedMs}ms): ${s.sentence}`);
  if (s.followUpSentence) {
    console.log(`    Follow-up: ${s.followUpSentence}`);
  }
}

if (maxMs >= 30000) {
  console.error(`FAIL: max explanation time ${maxMs}ms exceeded 30000ms budget.`);
  process.exit(1);
}
if (coveragePct < 70) {
  console.error(`FAIL: deeper-reason coverage ${coveragePct.toFixed(1)}% is below 70% target.`);
  process.exit(1);
}
