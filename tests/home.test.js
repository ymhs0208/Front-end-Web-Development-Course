import test from "node:test";
import assert from "node:assert/strict";
import { home } from "../dist/js/pages/home.js";

test("homepage keeps the normal practice entry and omits the Q5 audio test block", () => {
  const markup = home();

  assert.match(markup, /href="#practice"/);
  assert.match(markup, /開始闖關/);
  assert.match(markup, /一關一題/);
  assert.match(markup, /pixel-street/);
  assert.doesNotMatch(markup, /星/, "no stars on the cover");
  assert.doesNotMatch(markup, /開始第\s*5\s*題音效預覽/);
  assert.doesNotMatch(markup, /請先開啟音量/);
});
