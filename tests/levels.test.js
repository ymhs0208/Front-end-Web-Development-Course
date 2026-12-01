import test from "node:test";
import assert from "node:assert/strict";
import { bank } from "../dist/js/data/questions.js";
import {
  LEVEL_COUNT,
  canPlayLevel,
  getLevelProgress,
  gradeFor,
  levelState,
  levelThemes,
  recordLevelMiss,
  recordLevelResult,
  resetLevels,
} from "../dist/js/core/levels.js";
import { levelsPage } from "../dist/js/pages/levels.js";

function withStorage(run) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) },
  });
  try {
    run();
  } finally {
    if (saved) Object.defineProperty(globalThis, "localStorage", saved);
    else delete globalThis.localStorage;
  }
}

test("each theme is three existing questions, unchanged", () => {
  for (const theme of Object.values(levelThemes)) {
    assert.equal(theme.ids.length, LEVEL_COUNT);
    for (const id of theme.ids) assert.ok(bank.some((question) => question.id === id), id);
  }
  assert.deepEqual(levelThemes.call.ids, ["l4", "l5", "l6"]);
  assert.equal(levelThemes.call.startMoney, 300);
});

test("levels unlock one at a time and share one wallet", () => {
  withStorage(() => {
    assert.equal(levelState("call", 1), "open");
    assert.equal(levelState("call", 2), "locked");
    assert.equal(canPlayLevel("call", 2), false);
    recordLevelResult("call", 2, { correct: true, moneyAfter: 300 });
    assert.equal(getLevelProgress("call").cleared, 0, "cannot skip ahead");
    recordLevelResult("call", 1, { correct: false, moneyAfter: 200, optionIndex: 0 });
    assert.equal(levelState("call", 1), "cleared");
    assert.equal(levelState("call", 2), "open");
    assert.equal(getLevelProgress("call").money, 200);
    recordLevelResult("call", 2, { correct: true, moneyAfter: 200, optionIndex: 2 });
    recordLevelResult("call", 3, { correct: true, moneyAfter: 200, optionIndex: 0 });
    const progress = getLevelProgress("call");
    assert.equal(progress.cleared, 3);
    assert.equal(progress.best.money, 200);
    assert.equal(progress.best.grade, "silver");
    const page = levelsPage("call");
    assert.match(page, /銀錢包/);
    assert.match(page, /最後還剩 <strong>NT\$200/);
    assert.match(page, /data-level-reset="call"/);
    assert.doesNotMatch(page, /星/);
    resetLevels("call", "bankrupt");
    const after = getLevelProgress("call");
    assert.equal(after.cleared, 0);
    assert.equal(after.money, 300);
    assert.equal(after.best.money, 200, "best result is kept");
    assert.match(levelsPage("call"), /錢被騙光了/);
    assert.doesNotMatch(levelsPage("call"), /錢被騙光了/, "the banner shows once");
  });
});

test("grades come from the money kept", () => {
  assert.equal(gradeFor(400, 400).key, "gold");
  assert.equal(gradeFor(300, 400).key, "silver");
  assert.equal(gradeFor(200, 400).key, "bronze");
  assert.equal(gradeFor(100, 400).key, "iron");
  assert.equal(gradeFor(0, 300).key, "broke");
  assert.equal(gradeFor(300, 300).label, "金錢包");
});

test("a wrong answer keeps the level open, costs money and is counted until answered correctly", () => {
  withStorage(() => {
    recordLevelMiss("line", 1, 300);
    let progress = getLevelProgress("line");
    assert.equal(progress.cleared, 0, "still not cleared");
    assert.equal(progress.money, 300);
    assert.equal(progress.misses[1], 1);
    assert.equal(levelState("line", 1), "open");
    assert.equal(levelState("line", 2), "locked");
    assert.match(levelsPage("line"), /第 1 關還沒答對/);
    assert.match(levelsPage("line"), /已答錯 1 次，答對才能過關/);
    recordLevelMiss("line", 1, 200);
    recordLevelResult("line", 1, { correct: true, moneyAfter: 200, optionIndex: 1 });
    progress = getLevelProgress("line");
    assert.equal(progress.cleared, 1);
    assert.equal(progress.results[0].misses, 2);
    assert.match(levelsPage("line"), /答錯 2 次後答對/);
    recordLevelMiss("line", 3, 0);
    assert.equal(getLevelProgress("line").money, 200, "only the open level can record a miss");
  });
});
