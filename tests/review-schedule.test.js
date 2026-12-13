import test from "node:test";
import assert from "node:assert/strict";
import {
  DAY_MS,
  describeDue,
  dueReviewIds,
  nextReviewAt,
  pickReviewIds,
  reviewQueue,
  reviewState,
} from "../dist/js/core/review-schedule.js";
import { selectQuestions } from "../dist/js/core/engine.js";
import { activeRandomQuestionIds, bank } from "../dist/js/data/questions.js";
import { mistakePage } from "../dist/js/pages/mistakes.js";

const NOW = Date.UTC(2026, 11, 12, 12);
const at = (days) => NOW + days * DAY_MS;

test("review shows a first round without history and separates due and future questions", () => {
  const empty = mistakePage(NOW, []);
  assert.match(empty, /data-start="random"/);
  assert.doesNotMatch(empty, /data-start="review"/);
  const attempts = [
    { id: "line-scam-1", correct: true, time: NOW },
    { id: "l4", correct: false, time: NOW },
  ];
  const mixed = mistakePage(NOW, attempts);
  assert.match(mixed, /data-start="review"/);
  assert.match(mixed, /本輪 3 題，先複習 1 題/);
  assert.match(mixed, /今天要練[\s\S]*已經練過/);
  assert.equal(mixed.match(/class="review-card-safe"/g)?.length, 1);
  const complete = mistakePage(NOW, attempts.slice(0, 1));
  assert.match(complete, /今天的複習都完成了/);
  assert.doesNotMatch(complete, /今天要練/);
});

test("a wrong answer is due at once; correct answers wait 1, 3, 7, 14, 30 days", () => {
  const wrong = reviewState([{ id: "a", correct: false, time: at(0) }]);
  assert.equal(wrong.box, 0);
  assert.equal(wrong.dueAt, at(0));

  const history = [{ id: "a", correct: false, time: at(0) }];
  const expectedWait = [1, 3, 7, 14, 30, 30];
  expectedWait.forEach((days, index) => {
    history.push({ id: "a", correct: true, time: at(index + 1) });
    const state = reviewState(history);
    assert.equal(state.dueAt, at(index + 1) + days * DAY_MS, `correct #${index + 1}`);
  });
});

test("a first answer that is right starts further along (3 days)", () => {
  const state = reviewState([{ id: "a", correct: true, time: at(0) }]);
  assert.equal(state.box, 2);
  assert.equal(state.dueAt, at(3));
});

test("missing again sends a well-known question back to the start", () => {
  const state = reviewState([
    { id: "a", correct: true, time: at(0) },
    { id: "a", correct: true, time: at(3) },
    { id: "a", correct: false, time: at(10) },
  ]);
  assert.equal(state.box, 0);
  assert.equal(state.wrongCount, 1);
  assert.equal(state.dueAt, at(10));
});

test("the queue puts due mistakes first, then new questions, then the soonest due", () => {
  const ids = ["fresh", "mastered", "missed", "lateCorrect"];
  const attempts = [
    { id: "mastered", correct: true, time: at(-1) },   // due in 2 days
    { id: "missed", correct: false, time: at(-2) },    // due now (box 0)
    { id: "lateCorrect", correct: true, time: at(-4) },// box 2, due a day ago
  ];
  const queue = reviewQueue(ids, attempts, NOW);
  assert.deepEqual(queue.map((item) => item.id), ["missed", "lateCorrect", "fresh", "mastered"]);
  assert.deepEqual(dueReviewIds(ids, attempts, NOW), ["missed", "lateCorrect"]);
  assert.deepEqual(pickReviewIds(ids, attempts, 3, NOW), ["missed", "lateCorrect", "fresh"]);
  assert.equal(nextReviewAt(ids, attempts, NOW), at(2));
});

test("time order of saved attempts does not matter", () => {
  const ids = ["a"];
  const ordered = [{ id: "a", correct: false, time: at(-5) }, { id: "a", correct: true, time: at(-1) }];
  assert.deepEqual(reviewQueue(ids, ordered.slice().reverse(), NOW), reviewQueue(ids, ordered, NOW));
});

test("review practice covers all three topics, not only LINE", () => {
  const yesterday = Date.now() - DAY_MS;
  const attempts = [
    { id: "l5", correct: false, time: yesterday },
    { id: "shop-scam-2", correct: false, time: yesterday },
    { id: "line-scam-1", correct: true, time: yesterday },
  ];
  const ids = selectQuestions(bank, attempts, "review").map((question) => question.id);
  assert.equal(ids.length, 3);
  assert.ok(ids.includes("l5"));
  assert.ok(ids.includes("shop-scam-2"));
  assert.ok(!ids.includes("line-scam-1"), "a question answered right yesterday is not due yet");
  assert.ok(ids.every((id) => activeRandomQuestionIds.includes(id)));
});

test("due text reads naturally", () => {
  assert.equal(describeDue(at(-1), NOW), "今天");
  assert.equal(describeDue(at(0.5), NOW), "明天");
  assert.equal(describeDue(at(3), NOW), "3 天後");
});
