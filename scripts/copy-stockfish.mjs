import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const stockfishDir = path.join(rootDir, "node_modules", "stockfish");
const destDir = path.join(rootDir, "public", "engine");

if (!existsSync(stockfishDir)) {
  process.exit(0);
}

const candidateDirs = [
  path.join(stockfishDir, "bin"),
  path.join(stockfishDir, "src"),
  stockfishDir,
];

let sourceDir = null;
let filesToCopy = [];

for (const dir of candidateDirs) {
  if (!existsSync(dir)) continue;
  const entries = readdirSync(dir);
  const matched = entries.filter(
    (name) =>
      name.includes("lite-single") &&
      (name.endsWith(".js") || name.endsWith(".wasm"))
  );
  if (matched.length >= 2) {
    sourceDir = dir;
    filesToCopy = matched;
    break;
  }
}

if (!sourceDir || filesToCopy.length === 0) {
  console.warn("Stockfish lite-single files not found in node_modules/stockfish.");
  process.exit(0);
}

mkdirSync(destDir, { recursive: true });

for (const existing of readdirSync(destDir)) {
  if (!filesToCopy.includes(existing)) {
    rmSync(path.join(destDir, existing), { force: true });
  }
}

for (const file of filesToCopy) {
  copyFileSync(path.join(sourceDir, file), path.join(destDir, file));
}
