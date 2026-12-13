import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { renderAnswerDetails, renderSuccessResult } from "../dist/js/components/answer-summary.js";

const poster = /<figure class="answer-poster"><img src="assets\/poster-165\.jpg"/;

test("the 165 poster sits in 「為什麼要小心？」 on the explanation page, right or wrong", () => {
  assert.ok(existsSync(new URL("../dist/assets/poster-165.jpg", import.meta.url)));
  const why = renderAnswerDetails("<p>解析</p>");
  assert.match(why, /<summary>為什麼要小心？<\/summary>/);
  assert.match(why, poster, "wrong-answer explanations use this block");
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
