import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  activeRandomQuestionIds,
  bank,
} from "../dist/js/data/questions.js";
import { selectQuestions } from "../dist/js/core/engine.js";
import { validateDraft } from "../dist/js/core/session.js";
import { completionCard } from "../dist/js/components/completion.js";
import { pageNarration } from "../dist/js/features/page-narration.js";
import { getRewards } from "../dist/js/core/rewards.js";
import {
  RANDOM_PRACTICE_THEME_IDS,
  readLastRandomPracticeQuestionIds,
  rememberRandomPracticeQuestionIds,
} from "../dist/js/core/random-practice.js";
import { practice } from "../dist/js/pages/practice.js";
import { levelThemes } from "../dist/js/core/levels.js";
import { levelsPage } from "../dist/js/pages/levels.js";

function assertOneQuestionPerTheme(ids) {
  assert.equal(ids.length, 3);
  assert.equal(new Set(ids).size, 3);
  for (const themeIds of RANDOM_PRACTICE_THEME_IDS)
    assert.equal(ids.filter((id) => themeIds.includes(id)).length, 1);
}

test("round recap restores each result and offers targeted practice after a miss", () => {
  const draft = {
    ids: ["line-scam-1", "l4", "shop-scam-1"], randomPractice: true,
    index: 2, answered: true, correct: true, complete: true, score: 2,
    money: 900, outcomes: [true, false, true],
  };
  const restored = validateDraft(draft, bank);
  assert.deepEqual(restored.outcomes, draft.outcomes);
  const recap = completionCard(restored);
  assert.match(recap, /共 3 題，答對 2 題/);
  assert.match(recap, /NT\$900/);
  assert.match(recap, /data-start="review"/);
  assert.match(recap, /data-read data-idle-label="唸本輪結果"/);
  assert.equal(recap.match(/待複習/g)?.length, 1);
  assert.equal(recap.match(/安全的做法/g)?.length, 1);
  assert.doesNotMatch(recap, /round-scene is-perfect/);
  const older = validateDraft({ ...draft, outcomes: undefined }, bank);
  assert.deepEqual(older.outcomes, [null, null, true]);
  assert.doesNotMatch(completionCard(older), /待複習/);
  const perfect = validateDraft({ ...draft, score: 3, outcomes: [true, true, true] }, bank);
  assert.match(completionCard(perfect), /data-start="random"/);
  assert.match(completionCard(perfect), /round-scene is-perfect/);
});

test("a perfect round still offers the remaining due questions before another random round", () => {
  const round = { qs: bank.slice(0, 3), score: 3, outcomes: [true,true,true], randomPractice: true, reviewPractice: true, money: 1000 };
  const pending = completionCard(round, { dueCount: 4 });
  assert.match(pending, /今天還有 4 題待複習/);
  assert.match(pending, /data-start="review".*先複習 3 題/);
  const done = completionCard(round, { dueCount: 0 });
  assert.match(done, /今天的複習都完成了/);
  assert.match(done, /data-start="random"/);
});

test("reading the recap speaks the balance and advice without repeating punctuation", () => {
  const lines = ["練習完成！\n共 3 題，答對 2 題。", "剩餘練習金 NT$1,000", "熟人借錢？\n待複習\n安全的做法・先掛斷"];
  const round = { querySelectorAll: () => lines.map(innerText => ({innerText})) };
  const page = { querySelector: selector => selector === ".round-result" ? round : null };
  assert.equal(pageNarration("#exercise", page),
    "練習完成！共 3 題，答對 2 題。剩餘練習金 1000 元。熟人借錢？待複習。安全的做法，先掛斷。");
});

test("new badges require distinct correct scenarios, including all nine for the vault", () => {
  const attempts = activeRandomQuestionIds.map(id => ({ id, correct: true }));
  const missing = attempts.pop();
  const earned = () => getRewards(attempts, bank).badges.filter(b => b.earned).map(b => b.id);
  attempts.push(attempts[0], { ...missing, correct: false });
  assert.ok(earned().includes("call"));
  assert.ok(!earned().includes("shop"));
  assert.ok(!earned().includes("vault"));
  attempts.push(missing);
  assert.ok(earned().includes("shop"));
  assert.ok(earned().includes("vault"));
  assert.equal(earned().length, 7);
});

test("random practice draws one original question from each of the three existing topics", () => {
  const topicIds = ["line", "call", "shop"].flatMap((theme) => levelThemes[theme].ids);
  assert.equal(activeRandomQuestionIds.length, 9);
  assert.equal(new Set(activeRandomQuestionIds).size, 9);
  assert.deepEqual(activeRandomQuestionIds, topicIds);
  const allowed = new Set(topicIds);
  assert.ok(topicIds.every((id) => bank.some((question) => question.id === id)));

  const originalRandom = Math.random;
  let seed = 0x9e3779b9;
  const seen = new Set();
  const samples = new Set();
  try {
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    for (let run = 0; run < 500; run++) {
      const selected = selectQuestions(bank, [], "random");
      assertOneQuestionPerTheme(selected.map((question) => question.id));
      assert.ok(selected.every((question) => allowed.has(question.id)));
      for (const question of selected) {
        assert.equal(question, bank.find((original) => original.id === question.id), "selected data is the original question record");
        seen.add(question.id);
      }
      samples.add(selected.map((question) => question.id).sort().join(","));
    }
  } finally {
    Math.random = originalRandom;
  }
  assert.deepEqual([...seen].sort(), [...allowed].sort(), "all nine existing questions can appear in random draws");
  assert.ok(samples.size > 1, "different random draws can produce different sets");
});

test("the immediately previous draw is retained and excluded topic by topic", () => {
  const storage = {
    value: null,
    getItem(key) {
      assert.equal(key, "vault-random-practice-last-v1");
      return this.value;
    },
    setItem(key, value) {
      assert.equal(key, "vault-random-practice-last-v1");
      this.value = value;
    },
  };
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    const first = selectQuestions(bank, [], "random").map((question) => question.id);
    assertOneQuestionPerTheme(first);
    assert.equal(rememberRandomPracticeQuestionIds(first, storage), true);
    assert.deepEqual(readLastRandomPracticeQuestionIds(storage), first);

    const previous = readLastRandomPracticeQuestionIds(storage);
    const second = selectQuestions(bank, [], "random", null, previous).map((question) => question.id);
    assertOneQuestionPerTheme(second);
    for (const themeIds of RANDOM_PRACTICE_THEME_IDS) {
      const prior = first.find((id) => themeIds.includes(id));
      const current = second.find((id) => themeIds.includes(id));
      assert.notEqual(current, prior, "the same topic's question must differ from the previous draw");
    }
    assert.equal(rememberRandomPracticeQuestionIds(second, storage), true);
    assert.deepEqual(readLastRandomPracticeQuestionIds(storage), second, "the newest draw remains available for the next round");
  } finally {
    Math.random = originalRandom;
  }
});

test("mixed-topic random session survives refresh validation, while non-random sessions stay restricted", () => {
  const draft = {
    ids: ["line-scam-1", "l4", "shop-scam-1"],
    index: 0,
    score: 0,
    answered: false,
    complete: false,
    branchFlow: false,
    randomPractice: true,
    money: 300,
    branchPath: [],
    nextId: null,
  };
  const restored = validateDraft(draft, bank);
  assert.deepEqual(restored.qs.map((question) => question.id), draft.ids);
  assert.equal(restored.qs[0], bank.find((question) => question.id === "line-scam-1"));
  assert.equal(restored.qs[1].branchScenario, "familiar-new-account");
  assert.equal(restored.qs[2].type, "shop");
  assert.equal(restored.randomPractice, true);
  assert.equal(validateDraft({ ...draft, ids: ["line-scam-1", "line-scam-5", "line-scam-9"] }, bank), null);
  assert.equal(validateDraft({ ...draft, randomPractice: false }, bank), null);
});

test("the open map card starts the same level as the main action and locked cards stay inactive", () => {
  for (const theme of Object.keys(levelThemes)) {
    const html = levelsPage(theme);
    assert.ok(html.includes(`class="level-card" data-level-start="${theme}" data-level="1"`));
    assert.ok(html.includes(`class="primary level-start-next" data-level-start="${theme}" data-level="1"`));
    assert.doesNotMatch(html, /data-level="[23]"/);
  }
});

test("practice picker keeps original icons and reserves theme illustrations for level selection", () => {
  const markup = practice();
  assert.doesNotMatch(markup, /level-(?:line|call|shop)-illustration\.webp|ios-tile-illustration/);
  assert.match(markup, /class="ios-tile-icon pixel-tile-icon"/);
  assert.doesNotMatch(markup, /ios-tile-description|辨認假訊息|聽電話，辨認真假|找出網站的可疑處|每個主題各練一題，下次換題目/);
  assert.match(markup, /data-start="random">.*?<strong>隨機練習<\/strong>/);
  for (const theme of ["line", "call", "shop"]) {
    const image = `assets/level-${theme}-illustration.webp`;
    const page = levelsPage(theme);
    assert.ok(page.includes(`class="levels-theme-illustration" src="${image}?v=comic-mascots"`));
    assert.ok(existsSync(new URL(`../dist/${image}`, import.meta.url)));
  }
});

test("random shop restores the original find/decide/result state and rejects a different scene", async () => {
  const { createShopSession, tapSpot, goDecide, decide } = await import("../dist/js/core/shop-engine.js");
  const { flagIds, shopScenes } = await import("../dist/js/data/shop-scenarios.js");
  const ids = ["line-scam-1", "l4", "shop-scam-1"];
  const base = { ids, index: 2, score: 2, answered: false, complete: false, branchFlow: false, randomPractice: true, money: 400, branchPath: [] };
  let shop = createShopSession([ids[2]]);
  const flag = flagIds(shopScenes[ids[2]])[0];
  shop = tapSpot(shop, flag);
  let restored = validateDraft({ ...base, shopState: shop }, bank);
  assert.deepEqual(restored.shopState.found, [flag]);
  shop = goDecide(shop);
  shop = decide(shop, bank.find(q => q.id === ids[2]), 2).session;
  restored = validateDraft({ ...base, score: 3, answered: true, correct: true, selectedAnswer: 2, shopState: shop }, bank);
  assert.equal(restored.shopState.stage, "result");
  assert.equal(restored.shopState.correct, true);
  assert.equal(validateDraft({ ...base, shopState: createShopSession(["shop-scam-2"]) }, bank).shopState, null);
});

test("random call uses the original full call display and continues to the next mixed question", async () => {
  const { renderBranchStage } = await import("../dist/js/features/branch-chat.js");
  const qs = ["line-scam-1", "l4", "shop-scam-1"].map(id => bank.find(q => q.id === id));
  const session = { qs, index: 1, randomPractice: true, branchFlow: false, answered: false, interactionStage: "chat", money: 400 };
  const markup = renderBranchStage(session);
  assert.ok(markup.includes(qs[1].text));
  for (const option of qs[1].options) assert.ok(markup.includes(option));
  assert.match(markup, /call-voice-replay/);
  const result = renderBranchStage({ ...session, answered: true, correct: true, selectedAnswer: qs[1].answer });
  assert.ok(result.includes(qs[1].explain));
  assert.match(result, /data-next>下一題/);
});
