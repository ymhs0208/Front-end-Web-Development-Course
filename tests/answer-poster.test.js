import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { renderAnswerDetails, renderAnswerSummary, renderSuccessResult } from "../dist/js/components/answer-summary.js";

const poster = /<figure class="answer-poster"><img src="assets\/poster-165\.jpg"/;

test("the 165 poster stays inside the collapsed detailed explanation", () => {
  assert.ok(existsSync(new URL("../dist/assets/poster-165.jpg", import.meta.url)));
  const why = renderAnswerDetails("<p>解析</p>");
  assert.match(why, /<details class="answer-details"><summary>看詳細解析（為什麼要小心？）<\/summary>/);
  assert.match(why, poster, "wrong-answer explanations use this block");
  assert.match(why, /data-zoom-poster/);
  assert.match(why, /data-close-explanation/);
  assert.doesNotMatch(renderAnswerDetails("<p>選項</p>", "每個選項解析"), /data-zoom-poster/);
  assert.doesNotMatch(renderAnswerDetails("<p>選項</p>", "每個選項解析"), /answer-poster/, "other blocks stay text only");

  const correct = renderSuccessResult({
    topic: "LINE 詐騙情境",
    session: { index: 0, ids: ["q1"] },
    safety: "不點陌生連結",
    next: "",
    details: why,
  });
  assert.match(correct, /答對了/);
  assert.match(correct, poster, "correct answers show the poster too");
});

test("each answer shows its topic partner, a clear verdict and advice before the action", () => {
  for (const [id, partner] of [["line-scam-1", "cat"], ["l4", "shiba"], ["shop-scam-1", "bear"]]) {
    const src = `assets/home-mascot-${partner}.webp`;
    assert.ok(existsSync(new URL("../dist/" + src, import.meta.url)));
    const options = { reason: "風險提示", safety: "安全建議", next: "<button>下一題</button>" };
    const wrong = renderAnswerSummary({ ...options, session: { index: 0, ids: [id] }, correct: false });
    const right = renderAnswerSummary({ ...options, session: { index: 1, qs: [{ id: "other" }, { id }] }, correct: true });
    for (const html of [wrong, right]) {
      assert.ok(html.includes(src));
      assert.match(html, /安全的做法[\s\S]+安全建議[\s\S]+下一題/);
    }
    assert.match(wrong, /答錯了[\s\S]+為什麼錯[\s\S]+風險提示[\s\S]+安全的做法/);
    assert.doesNotMatch(wrong, /answer-praise/);
    assert.match(right, /答對了[\s\S]+answer-praise/);
    assert.doesNotMatch(right, /為什麼錯|風險提示/);
  }
});
