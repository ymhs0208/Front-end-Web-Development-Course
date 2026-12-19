import test from "node:test";
import assert from "node:assert/strict";
import { bank } from "../dist/js/data/questions.js";
import {
  LEVEL_COUNT,
  canPlayLevel,
  debitWallet,
  getLevelProgress,
  getWalletBalance,
  gradeFor,
  levelState,
  levelThemes,
  recordLevelMiss,
  recordLevelResult,
  resetLevels,
} from "../dist/js/core/levels.js";
import { levelsPage } from "../dist/js/pages/levels.js";
import { rewardsPage } from "../dist/js/pages/rewards.js";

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
  assert.deepEqual(Object.values(levelThemes).map((theme) => theme.startMoney), [1000, 1000, 1000]);
});

test("the single recovery comic is only on the familiar-call level map", () => {
  withStorage(() => {
    const call = levelsPage("call");
    assert.match(call, /<details class="recovery-comic">/);
    assert.match(call, /被騙了怎麼辦？/);
    assert.match(call, /assets\/anti-scam-recovery-comic\.webp\?v=20261207/);
    assert.equal((call.match(/class="recovery-comic"/g) || []).length, 1);
    assert.doesNotMatch(levelsPage("line"), /recovery-comic/);
    assert.doesNotMatch(levelsPage("shop"), /recovery-comic/);
  });
});

test("the final reminders appear only when all three routes are cleared", () => {
  withStorage(() => {
    for (const theme of Object.values(levelThemes)) {
      for (let n = 1; n <= LEVEL_COUNT; n++) {
        assert.doesNotMatch(rewardsPage(), /九關全過/);
        recordLevelResult(theme.id, n, { correct: true });
      }
    }
    const results = rewardsPage();
    assert.match(results, /九關全過/);
    assert.match(results, /陌生連結不要點.*掛斷再查證.*購物自己開官方 App/s);
    resetLevels("line", "restart");
    assert.doesNotMatch(rewardsPage(), /九關全過/);
  });
});

test("levels unlock one at a time and share one wallet", () => {
  withStorage(() => {
    assert.equal(levelState("call", 1), "open");
    assert.equal(levelState("call", 2), "locked");
    assert.equal(canPlayLevel("call", 2), false);
    recordLevelResult("call", 2, { correct: true, moneyAfter: 1000 });
    assert.equal(getLevelProgress("call").cleared, 0, "cannot skip ahead");
    recordLevelResult("call", 1, { correct: false, moneyAfter: 900, optionIndex: 0 });
    assert.equal(levelState("call", 1), "cleared");
    assert.equal(levelState("call", 2), "open");
    assert.equal(getLevelProgress("call").money, 900);
    recordLevelResult("call", 2, { correct: true, moneyAfter: 900, optionIndex: 2 });
    recordLevelResult("call", 3, { correct: true, moneyAfter: 900, optionIndex: 0 });
    const progress = getLevelProgress("call");
    assert.equal(progress.cleared, 3);
    assert.equal(progress.best.money, 900);
    assert.equal(progress.best.grade, "silver");
    const page = levelsPage("call");
    assert.match(page, /銀錢包/);
    assert.match(page, /data-shared-wallet>NT\$900/);
    assert.equal(getLevelProgress("shop").money, 900);
    assert.match(page, /data-level-reset="call"/);
    assert.doesNotMatch(page, /星/);
    recordLevelMiss("line", 1, 0);
    resetLevels("call", "bankrupt");
    const after = getLevelProgress("call");
    assert.equal(after.cleared, 0);
    assert.equal(after.money, 1000);
    assert.equal(after.best.money, 900, "best result is kept");
    assert.match(levelsPage("call"), /我的錢包用完了/);
    assert.doesNotMatch(levelsPage("call"), /我的錢包用完了/, "the banner shows once");
  });
});

test("theme and free-practice deductions spend from one migrated wallet", () => {
  withStorage(() => {
    localStorage.setItem("vault-levels-v1", JSON.stringify({
      line: { money: 900, walletVersion: 2 },
      shop: { money: 800, walletVersion: 2 },
    }));
    assert.equal(getWalletBalance(), 800);
    assert.equal(recordLevelMiss("line", 1).money, 700);
    assert.equal(debitWallet().money, 600);
    assert.equal(getLevelProgress("call").money, 600);
    resetLevels("line");
    assert.equal(getLevelProgress("shop").money, 600);
    assert.match(rewardsPage(), /我的錢包 <strong data-shared-wallet>NT\$600/);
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

test("legacy level balances keep their deductions and grade after the starting amount changes", () => {
  withStorage(() => {
    localStorage.setItem("vault-levels-v1", JSON.stringify({
      call: {
        cleared: 1,
        money: 200,
        results: [{ moneyAfter: 200 }],
        best: { money: 200, grade: "silver" },
        misses: { 1: 1 },
      },
    }));
    const migrated = getLevelProgress("call");
    assert.equal(migrated.money, 900);
    assert.equal(migrated.results[0].moneyAfter, 900);
    assert.equal(migrated.best.money, 900);
    assert.equal(gradeFor(migrated.best.money, levelThemes.call.startMoney).key, "silver");
    recordLevelMiss("call", 2, 800);
    assert.equal(getLevelProgress("call").money, 800);
    assert.equal(getLevelProgress("call").results[0].moneyAfter, 900);
  });
});

test("results show the correct first, retry, and review actions for saved theme progress", () => {
  withStorage(() => {
    recordLevelResult("line", 1, { correct: true, moneyAfter: 1000 });
    recordLevelMiss("line", 2, 900);
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      recordLevelResult("call", level, { correct: true, moneyAfter: 1000 });
    }
    const page = rewardsPage();
    assert.match(page, /已通過 <strong>4 \/ 9<\/strong> 關/);
    assert.match(page, /data-level-start="line" data-level="2" aria-label="再試第 2 關：LINE 詐騙情境"/);
    assert.match(page, /data-level-start="shop" data-level="1" aria-label="開始第 1 關：假購物網站找碴"/);
    assert.match(page, /href="#levels-call" aria-label="查看關卡與重玩：熟人來電借錢"/);
    assert.match(page, /本次等第 <strong>金錢包<\/strong>/);
    assert.match(page, /data-reset-progress/);
  });
});
