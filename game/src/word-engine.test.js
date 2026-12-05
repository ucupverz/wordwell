import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  COMMON_WORDS,
  PUZZLES,
  describeMove,
  differenceCount,
  getDailyPuzzle,
  getPuzzleAt,
  getPuzzleCount,
  getPuzzleDescription,
  getPuzzleDifficulty,
  getPuzzleMeta,
  getPuzzleProgress,
  getPuzzleResultBadge,
  getPuzzleResultText,
  getPuzzleRouteMove,
  getPuzzleRouteText,
  getPuzzleScore,
  getPuzzleStatus,
  isLegalMove,
  isLegalRoute,
  validatePuzzleCatalog,
} from "./word-engine.js";

test("engine fundamentals count and describe exactly the changed position", () => {
  assert.equal(differenceCount("cold", "cord"), 1);
  assert.equal(differenceCount("cold", "warm"), 4);
  assert.equal(differenceCount("cat", "cats"), Infinity);
  assert.deepEqual(describeMove("cold", "cord"), { index: 2, before: "l", after: "r" });
});

test("every bundled puzzle route is legal, complete, and has accurate metadata", () => {
  assert.equal(validatePuzzleCatalog(), true);
  assert.equal(getPuzzleCount(), PUZZLES.length);
  for (const [index, puzzle] of PUZZLES.entries()) {
    assert.equal(puzzle.words[0], puzzle.start, `puzzle ${index} starts correctly`);
    assert.equal(puzzle.words.at(-1), puzzle.target, `puzzle ${index} ends correctly`);
    assert.equal(new Set(puzzle.words).size, puzzle.words.length, `puzzle ${index} has no repeated route words`);
    assert.ok(isLegalRoute(puzzle.words, puzzle), `puzzle ${index} route is legal`);
    assert.ok(puzzle.par >= puzzle.words.length - 1, `puzzle ${index} par accommodates its route`);
    assert.deepEqual(getPuzzleRouteMove(puzzle, 0), { from: puzzle.words[0], to: puzzle.words[1] });
    assert.equal(getPuzzleRouteText(puzzle), puzzle.words.join(" → "));
    assert.deepEqual(getPuzzleMeta(puzzle), { start: puzzle.start, target: puzzle.target, par: puzzle.par, index });
    assert.equal(getPuzzleDescription(puzzle), `${puzzle.start} → ${puzzle.target} in ${puzzle.par} moves`);
    assert.equal(getPuzzleDifficulty(puzzle), puzzle.par <= 2 ? "QUICK" : puzzle.par <= 5 ? "STEADY" : "SCENIC");
  }
});

test("catalog lookup wraps negative and overlarge indexes", () => {
  assert.equal(getPuzzleAt(0), PUZZLES[0]);
  assert.equal(getPuzzleAt(PUZZLES.length), PUZZLES[0]);
  assert.equal(getPuzzleAt(-1), PUZZLES.at(-1));
});

test("daily puzzle and date key use UTC calendar days deterministically", () => {
  const lateUtc = new Date("2026-12-05T23:59:59.000Z");
  assert.deepEqual(getDailyPuzzle(lateUtc), getDailyPuzzle(new Date("2026-12-05T00:00:00.000Z")));
  assert.notDeepEqual(getDailyPuzzle(lateUtc), getDailyPuzzle(new Date("2026-12-06T00:00:00.000Z")));
});

test("move validation rejects wrong length, multiple changes, repeats, and repeated slots", () => {
  const puzzle = PUZZLES[0];
  assert.equal(isLegalMove("cold", "cord", puzzle, ["cold"]), true);
  assert.equal(isLegalMove("cold", "cod", puzzle, ["cold"]), false);
  assert.equal(isLegalMove("cold", "warm", puzzle, ["cold"]), false);
  assert.equal(isLegalMove("cold", "cold", puzzle, ["cold"]), false);
  assert.equal(isLegalMove("cord", "cold", puzzle, ["cold", "cord"]), false);
  assert.equal(isLegalMove("cord", "card", puzzle, ["cold", "cord"]), true);
  assert.equal(isLegalMove("cord", "card", puzzle, ["cold", "cord", "card"]), false);
  assert.equal(isLegalMove("cord", "c0rd", puzzle, ["cold", "cord"]), false);
  assert.equal(isLegalMove("cord", "ward", puzzle, ["cold", "cord"]), false);
});

test("common words and puzzle-route words are both admitted", () => {
  assert.ok(COMMON_WORDS.has("kind"));
  assert.equal(isLegalMove("mind", "kind", PUZZLES[1], ["mind"]), true);
  assert.equal(isLegalMove("cold", "cord", PUZZLES[0], ["cold"]), true);
});

test("result sentences use grammatical singular and plural for moves and par", () => {
  const oneMovePuzzle = { start: "read", target: "road", par: 1 };
  assert.equal(getPuzzleResultText(["read", "road"], oneMovePuzzle), "You arrived in 1 move. One small change at a time, and the meaning made its own journey.");
  assert.equal(getPuzzleResultText(["mind", "kind"], { start: "mind", target: "kind", par: 4 }), "You found a shorter route: 1 move where the card allowed 4 moves. Each turn made a new word.");
  assert.equal(getPuzzleResultText(["cold", "cord", "card", "ward", "warm"], PUZZLES[0]), "You arrived in 4 moves. One small change at a time, and the meaning made its own journey.");
  assert.equal(getPuzzleResultText(["read", "road"], { start: "read", target: "road", par: 3 }), "You found a shorter route: 1 move where the card allowed 3 moves. Each turn made a new word.");
});

test("status, badge, score, and progress report completion and remaining moves", () => {
  const puzzle = PUZZLES[0];
  assert.equal(getPuzzleStatus(["cold"], puzzle), "in-progress");
  assert.equal(getPuzzleStatus(puzzle.words, puzzle), "complete");
  assert.equal(getPuzzleStatus(["cold", "cord", "card", "ward", "warm", "farm"], puzzle), "out-of-moves");
  assert.equal(getPuzzleResultBadge(puzzle.words, puzzle), "ARRIVED");
  assert.equal(getPuzzleResultBadge(["cold"], puzzle), "IN PROGRESS");
  assert.equal(getPuzzleScore(puzzle.words, puzzle), 0);
  assert.deepEqual(getPuzzleProgress(["cold", "cord"], puzzle), { moves: 1, par: 4, remaining: 3 });
});

for (const puzzle of PUZZLES) {
  test(`puzzle ${puzzle.start} → ${puzzle.target}: each catalog route edge is accepted`, () => {
    for (let index = 0; index < puzzle.words.length - 1; index += 1) {
      assert.deepEqual(getPuzzleRouteMove(puzzle, index), { from: puzzle.words[index], to: puzzle.words[index + 1] });
      assert.equal(isLegalMove(puzzle.words[index], puzzle.words[index + 1], puzzle, puzzle.words.slice(0, index + 1)), true);
    }
  });
}

for (let index = 0; index < PUZZLES.length; index += 1) {
  test(`daily route index ${index} resolves to its exact catalog entry`, () => {
    const puzzle = getPuzzleAt(index);
    assert.equal(PUZZLES.indexOf(puzzle), index);
    assert.equal(puzzle.words[0], puzzle.start);
    assert.equal(puzzle.words.at(-1), puzzle.target);
  });
}

for (const [index, puzzle] of PUZZLES.entries()) {
  test(`puzzle metadata keeps catalog index aligned at ${index}`, () => {
    const daily = getDailyPuzzle(new Date("2026-12-05T00:00:00.000Z"));
    const selected = getPuzzleAt(index);
    assert.equal(selected.start, puzzle.start);
    assert.equal(selected.target, puzzle.target);
    assert.ok(Number.isInteger(daily.index));
  });
}

test("README documents the exact live badges and offline verification", async () => {
  const { readFile } = await import("node:fs/promises");
  const readme = await readFile(new URL("../../README.md", import.meta.url), "utf8");
  const bounty = "u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01";
  const expectedBadge = `[![make.fun · ${bounty}](https://make.fun/badge/${bounty}.svg)](https://make.fun/bounty/${bounty}?utm_source=github&utm_medium=readme&utm_campaign=${bounty})`;
  assert.ok(readme.split(/\r?\n/).includes(expectedBadge));
  assert.ok(readme.includes(`https://make.fun/badge/${bounty}/ucupverz/wordwell/rank.svg`));
  assert.ok(readme.includes(`https://make.fun/badge/${bounty}/ucupverz/wordwell/reward.svg`));
  assert.match(readme, /node --test game\/src\/word-engine\.test\.js/);
  assert.match(readme, /MIT/);
  assert.match(readme, /https:\/\/make\.fun\/bounty\//);
});

 test("pause controls are actual accessible elements and keyboard behavior is truthful", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const script = await readFile(new URL("./main.js", import.meta.url), "utf8");
  for (const id of ["pause-button", "resume-button", "pause-overlay", "submit-button"]) assert.ok(html.includes(`id="${id}"`), `${id} exists in the interface`);
  assert.match(script, /event\.key === "Escape"[\s\S]*?togglePause\(\)/);
  assert.match(script, /input\.disabled = paused \|\| finished/);
  assert.match(script, /if \(finished \|\| paused\) return/);
});

test("the dossier runner refuses a destination that aliases its source game", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const result = spawnSync(process.execPath, [join(root, "main.ts"), "--check-output"], {
    cwd: root,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: root },
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /output path.*overlap/i);
});

console.log(`Checked ${PUZZLES.length} bundled puzzles and ${PUZZLES.reduce((total, puzzle) => total + puzzle.words.length - 1, 0)} catalog route moves.`);

