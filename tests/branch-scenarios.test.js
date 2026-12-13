import test from "node:test";
import assert from "node:assert/strict";
import {
  activeRandomQuestionIds,
  activeLineQuestionIds,
  bank,
  branchScenarios,
} from "../dist/js/data/questions.js";
import { compactOptions } from "../dist/js/data/compact-options.js";
import { selectQuestions } from "../dist/js/core/engine.js";
import { validateDraft } from "../dist/js/core/session.js";
import { getCompanion, getRewards } from "../dist/js/core/rewards.js";
import {
  getScenarioResults,
  getState,
  loadState,
  recordResult,
  recordScenarioResult,
} from "../dist/js/core/store.js";
import { practice } from "../dist/js/pages/practice.js";
import { initIntegration } from "../dist/js/features/integration.js";
import { renderLineChatQuestion } from "../dist/js/features/line-chat.js";

const branchNodes = bank.filter((question) => question.branchScenario);
const byId = new Map(branchNodes.map((question) => [question.id, question]));

function safeVerifiedPath() {
  return [
    {
      nodeId: "l4",
      questionId: "l4",
      optionIndex: 2,
      optionText: byId.get("l4").options[2],
      correct: true,
    },
    {
      nodeId: "l5",
      questionId: "l5",
      optionIndex: 2,
      optionText: byId.get("l5").options[2],
      correct: true,
    },
    {
      nodeId: "l6",
      questionId: "l6",
      optionIndex: 0,
      optionText: byId.get("l6").options[0],
      correct: true,
    },
  ];
}

test("branch nodes align options, outcomes, compact labels, links, and ending IDs", () => {
  assert.equal(branchScenarios.length, 1);
  for (const question of branchNodes) {
    assert.equal(question.options.length, 3, `${question.id} should have 3 choices`);
    assert.equal(question.branchResponses.length, question.options.length);
    assert.equal(question.next.length, question.options.length);
    assert.equal(question.endingIds.length, question.options.length);
    assert.equal(compactOptions[question.id].length, question.options.length);
    for (let i = 0; i < question.next.length; i++) {
      const nextId = question.next[i];
      if (nextId !== null) {
        assert.ok(byId.has(nextId), `${question.id} -> ${nextId}`);
        assert.equal(question.endingIds[i], null);
      } else assert.ok(question.endingIds[i], `${question.id} option ${i} needs an ending ID`);
    }
  }
});

test("every node is reachable from the start and every path terminates without a cycle", () => {
  const scenario = branchScenarios[0];
  const root = byId.get(scenario.startId);
  assert.ok(root?.branchStart);
  const reached = new Set();
  function visit(id, path = []) {
    assert.ok(!path.includes(id), `cycle found at ${[...path, id].join(" -> ")}`);
    const question = byId.get(id);
    assert.ok(question, `missing node ${id}`);
    reached.add(id);
    const children = question.next.filter(Boolean);
    if (!children.length) return 1;
    return 1 + Math.max(...children.map((child) => visit(child, [...path, id])));
  }
  const longestPath = visit(scenario.startId);
  assert.equal(reached.size, branchNodes.length);
  assert.ok(longestPath <= 8);
});

test("the phone-call practice is three questions in a fixed order, one number each", () => {
  assert.deepEqual(branchNodes.map((question) => question.id), ["l4", "l5", "l6"]);
  assert.deepEqual(byId.get("l4").next, ["l5", "l5", "l5"]);
  assert.deepEqual(byId.get("l5").next, ["l6", "l6", "l6"]);
  assert.deepEqual(byId.get("l6").next, [null, null, null]);
  assert.deepEqual(branchNodes.map((question) => question.callerNumber), ["0933 587 487", "02 6609 4984", "未顯示號碼"]);
  assert.equal(byId.get("l5").callerLocation, "臺北");
});

test("branch mode starts at the root while random practice samples the three selected topics", () => {
  const scenario = branchScenarios[0];
  const branchStart = selectQuestions(bank, [], scenario.mode);
  assert.deepEqual(branchStart.map((question) => question.id), [scenario.startId]);
  const lineQuestions = selectQuestions(bank, [], "line");
  assert.equal(lineQuestions.length, 3);
  assert.deepEqual(lineQuestions.map((question) => question.id).sort(), [...activeLineQuestionIds].sort());
  assert.ok(lineQuestions.every((question) => question.type === "line" && !question.branchScenario));
  const randomQuestions = selectQuestions(bank, [], "random");
  assert.equal(randomQuestions.length, 3);
  assert.equal(new Set(randomQuestions.map((question) => question.id)).size, 3);
  assert.ok(randomQuestions.every((question) => activeRandomQuestionIds.includes(question.id)));
  assert.equal(activeRandomQuestionIds.length, 9);
  assert.equal(activeRandomQuestionIds.filter((id) => id.startsWith("line-scam-")).length, 3);
  assert.equal(activeRandomQuestionIds.filter((id) => /^l[456]$/.test(id)).length, 3);
  assert.equal(activeRandomQuestionIds.filter((id) => id.startsWith("shop-scam-")).length, 3);
});

test("the replacement quiz contains the nine supplied LINE scam scenarios", () => {
  const regular = bank.filter((question) => !question.branchScenario && question.type === "line");
  assert.equal(regular.length, 9);
  assert.deepEqual(regular.map((question) => question.id).sort(), Array.from({ length: 9 }, (_, i) => `line-scam-${i + 1}`).sort());
  assert.ok(regular.every((question) => question.type === "line" && question.options.length === 3));
  assert.deepEqual(new Set(regular.map((question) => question.answer)), new Set([1]));
  assert.match(regular[0].text, /差幾票進決賽/);
  assert.ok(regular[0].text.length <= 24, "Q1 stays concise on large-text mobile screens");
  assert.match(regular[8].text, /NT\$1,000 保證金/);
});

test("questions 1, 5, and 9 lead with one direct message and no scenario heading", () => {
  const question1 = bank.find((question) => question.id === "line-scam-1");
  assert.equal(question1.sender, "陌生人 · LINE 聯絡人");
  assert.equal(question1.interaction, "vote-link");
  assert.equal(question1.segments.length, 1);
  assert.doesNotMatch(question1.text, /阿明|好友|朋友/);

  const question5 = bank.find((question) => question.id === "line-scam-5");
  assert.equal(question5.interaction, "support-call");
  assert.equal(question5.segments.length, 2);
  assert.match(question5.segments[0].text, /LINE 官方客服/);
  assert.match(question5.segments[1].text, /螢幕共享/);

  const question9 = bank.find((question) => question.id === "line-scam-9");
  assert.equal(question9.interaction, "job-offer");
  assert.match(question9.segments[1].text, /正式上工前請先繳 NT\$1,000 保證金/);
  assert.doesNotMatch(question9.segments[1].text, /你回覆後|對方表示/);

  for (const question of [question1, question5, question9]) {
    const html = renderLineChatQuestion(question, { index: 0, qs: [question] });
    assert.ok(!html.includes(`<h1>${question.title}</h1>`));
    assert.match(html, /aria-label="模擬對話"/);
    assert.equal((html.match(/class="line-chat-incoming-bubble"/g) || []).length, 1);
  }
});

test("question 5 retains the safe hang-up answer and explicit scam warning", () => {
  const question = bank.find((item) => item.id === "line-scam-5");
  assert.equal(question.interaction, "support-call");
  assert.equal(question.answer, 1);
  assert.match(question.options[1], /立即掛斷電話/);
  assert.match(question.explain, /絕不會主動以語音電話聯繫用戶/);
});

test("all mode includes the three active LINE questions without branch-only nodes", () => {
  const selected = selectQuestions(bank, [], "all");
  assert.equal(selected.length, 3);
  assert.deepEqual(selected.map((question) => question.id).sort(), [...activeLineQuestionIds].sort());
  assert.deepEqual(new Set(selected.map((question) => question.type)), new Set(["line"]));
  assert.ok(selected.every((question) => !question.branchScenario));
});

test("the practice page opens a level map for each theme", () => {
  const markup = practice();
  assert.match(markup, /href="#levels-line"/);
  assert.match(markup, /href="#levels-call"/);
  assert.match(markup, /href="#levels-shop"/);
  assert.match(markup, /熟人來電借錢/);
  assert.match(markup, /一關一題/);
  assert.match(markup, /data-start="random"/);
  assert.doesNotMatch(markup, /答錯扣/);
  assert.doesNotMatch(markup, /星/);
});

test("VaultTraining exposes scenario history and accepts the branch start mode", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  const starts = [];
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: { addEventListener() {} },
  });
  try {
    initIntegration({ start: (mode) => starts.push(mode) });
    assert.equal(typeof window.VaultTraining.getScenarioResults, "function");
    window.VaultTraining.startPractice("borrow-branch");
    window.VaultTraining.startPractice("all");
    window.VaultTraining.startPractice("phone");
    window.VaultTraining.startPractice("unrecognized-mode");
    assert.deepEqual(starts, ["borrow-branch", "all", "phone", "random"]);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "window", descriptor);
    else delete globalThis.window;
  }
});

test("branch attempts earn stars without changing the three-question completion total", () => {
  const rewards = getRewards([{ id: "l4", correct: false }], bank);
  assert.equal(rewards.stars, 1);
  assert.equal(rewards.completed, 0);
  assert.equal(rewards.total, 3);
});

test("participation medals recognize attempts while the guardian medal requires correct answers", () => {
  const ids = ["line-scam-1", "line-scam-5", "line-scam-9"];
  const attempts = ids.map((id) => ({ id, correct: false }));
  const earned = (history) => getRewards(history, bank).badges.filter((badge) => badge.earned).map((badge) => badge.id);

  assert.deepEqual(earned(attempts.slice(0, 1)), ["first"]);
  assert.deepEqual(earned(attempts.slice(0, 2)), ["first", "three"]);
  assert.deepEqual(earned(attempts), ["first", "three", "all"]);
  assert.deepEqual(earned([...attempts, ...ids.map((id) => ({ id, correct: true }))]), ["first", "three", "types", "all"]);
});

test("the companion still earns the crown at nine stars after the active quiz is shortened", () => {
  assert.equal(getCompanion(3, 3).stage, "helper");
  assert.equal(getCompanion(3, 3).remaining, 6);
  assert.equal(getCompanion(9, 3).stage, "guardian");
});

test("an answered branch node restores its selected answer and next target", () => {
  const firstStep = {
    nodeId: "l4",
    questionId: "l4",
    optionIndex: 0,
    optionText: byId.get("l4").options[0],
    correct: false,
  };
  const draft = validateDraft(
    {
      ids: ["l4"],
      index: 0,
      score: 0,
      answered: true,
      complete: false,
      correct: false,
      selectedAnswer: 0,
      branchPath: [firstStep],
      branchFlow: true,
      nextId: "l5",
    },
    bank,
  );
  assert.equal(draft.branchFlow, true);
  assert.equal(draft.branchScenario, "familiar-new-account");
  assert.equal(draft.selectedAnswer, 0);
  assert.equal(draft.nextId, "l5");
  assert.deepEqual(draft.branchPath, [firstStep]);

  const invalid = validateDraft(
    {
      ids: ["l4"],
      index: 0,
      score: 0,
      answered: true,
      complete: false,
      correct: false,
      selectedAnswer: 0,
      branchPath: [firstStep],
      branchFlow: true,
      nextId: "p1",
    },
    bank,
  );
  assert.equal(invalid, null);
});

test("a completed scenario is stored locally, retrieved as a copy, and emitted as a full-result event", () => {
  const descriptors = Object.fromEntries(
    ["localStorage", "window", "CustomEvent"].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  const data = new Map();
  const events = [];
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    writable: true,
    value: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, String(value)),
    },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: { dispatchEvent: (event) => (events.push(event), true) },
  });
  if (typeof globalThis.CustomEvent !== "function")
    Object.defineProperty(globalThis, "CustomEvent", {
      configurable: true,
      writable: true,
      value: class CustomEvent {
        constructor(type, options = {}) {
          this.type = type;
          this.detail = options.detail;
        }
      },
    });

  try {
    loadState();
    const result = recordScenarioResult({
      scenarioId: "familiar-new-account",
      path: safeVerifiedPath(),
      endingId: "hidden-number-verified",
      score: 3,
      maxScore: 3,
      completedAt: 1234,
    });
    assert.equal(result.scenarioId, "familiar-new-account");
    assert.equal(result.path.length, 3);
    assert.equal(result.path[0].optionText, byId.get("l4").options[2]);
    assert.equal(result.endingId, "hidden-number-verified");
    assert.equal(result.score, 3);
    assert.equal(result.maxScore, 3);
    assert.equal(events.at(-1).type, "vault:scenario-result-saved");
    assert.deepEqual(events.at(-1).detail, result);
    assert.ok(data.has("vault-scenario-results-v1"));

    loadState();
    assert.deepEqual(getScenarioResults(), [result]);
    const returnedCopy = getScenarioResults();
    returnedCopy[0].path[0].optionText = "被修改的副本";
    assert.equal(getScenarioResults()[0].path[0].optionText, byId.get("l4").options[2]);

    recordResult({ questionId: "line-scam-1", correct: false });
    assert.equal(getState().attempts.length, 1);
    assert.equal(JSON.parse(data.get("vault-training-v1")).attempts.length, 1);
    assert.equal(getScenarioResults().length, 1);
  } finally {
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test("inconsistent scenario paths and endings are rejected", () => {
  assert.throws(
    () =>
      recordScenarioResult({
        scenarioId: "familiar-new-account",
        path: safeVerifiedPath(),
        endingId: "invented-ending",
        score: 3,
        maxScore: 3,
      }),
    /不符合題庫設定/,
  );
});

test("each familiar-caller call has its recorded 國語 voice file", async () => {
  const { existsSync } = await import("node:fs");
  const expected = { l4: "assets/call-l4-v2.m4a", l5: "assets/call-l5-v2.m4a", l6: "assets/call-l6-v2.m4a" };
  for (const [id, src] of Object.entries(expected)) {
    const question = bank.find((item) => item.id === id);
    assert.equal(question.callerAudio, src, id);
    assert.ok(existsSync(new URL(`../dist/${src}`, import.meta.url)), src);
    assert.match(question.text, /花花|是我啦/, "caller lines use the female name 花花");
  }
});
