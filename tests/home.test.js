import test from "node:test";
import assert from "node:assert/strict";
import { home } from "../dist/js/pages/home.js";

test("homepage starts random practice by default and keeps the topic picker", () => {
  const markup = home();

  assert.match(markup, /href="#practice"/);
  assert.match(markup, /<button[^>]+class="primary home-start-button" data-start="random">\s*<span[^>]*><strong>開始闖關<\/strong><span>隨機出題<\/span>/);
  assert.match(markup, /選練習主題/);
  assert.match(markup, /pixel-street/);
  assert.match(markup, /src="assets\/taichung-street-clear-sky\.webp"/);
  assert.doesNotMatch(markup, /星/, "no stars on the cover");
  assert.doesNotMatch(markup, /開始第\s*5\s*題音效預覽/);
  assert.doesNotMatch(markup, /請先開啟音量/);
});
