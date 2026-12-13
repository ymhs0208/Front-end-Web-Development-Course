import test from "node:test";
import assert from "node:assert/strict";
import { home } from "../dist/js/pages/home.js";
import { sdgsPage } from "../dist/js/pages/sdgs.js";
import { pageNarration } from "../dist/js/features/page-narration.js";

test("a paused round reuses the one home action, including its spoken directions", () => {
  const round = { randomPractice: true, reviewPractice: true, index: 1, qs: [{}, {}, {}], complete: false };
  const paused = home(round);
  assert.match(paused, /data-resume>/);
  assert.match(paused, /繼續練習.*今日複習 第 2 \/ 3 題/);
  assert.doesNotMatch(paused, /data-start=/);
  const speech = pageNarration("#home", { querySelector: s => s.startsWith("[data-resume]") ? { innerText: "今日複習 第 2 / 3 題" } : null });
  assert.match(speech, /繼續練習.*第 2 題，共 3 題/);
  assert.doesNotMatch(home({ ...round, complete: true }), /data-resume/);
  assert.doesNotMatch(home({ ...round, randomPractice: false, level: 1 }), /data-resume/);
});

test("homepage starts random practice by default and keeps the topic picker", () => {
  const markup = home();

  assert.match(markup, /href="#practice"/);
  assert.match(markup, /<button[^>]+class="primary home-start-button" data-start="random">\s*<span[^>]*><strong>開始練習<\/strong><span>三種詐騙各抽一題<\/span>/);
  assert.match(markup, /data-font-level="3"/, "font size is reachable on the cover");
  assert.match(markup, /選練習主題/);
  assert.match(markup, /pixel-street/);
  assert.match(markup, /src="assets\/taichung-street-clear-sky\.webp"/);
  assert.doesNotMatch(markup, /星/, "no stars on the cover");
  assert.doesNotMatch(markup, /開始第\s*5\s*題音效預覽/);
  assert.doesNotMatch(markup, /請先開啟音量/);
});

test("cover SDG link opens the SDGs page, which explains SDG 3 and SDG 4", () => {
  assert.match(home(), /class="home-sdg"><a href="#sdgs">/);
  const page = sdgsPage();
  assert.match(page, /<h1 id="sdgs-title">我們和 SDGs<\/h1>/);
  assert.match(page, /SDG 3 健康與福祉/);
  assert.match(page, /SDG 4 優質教育/);
  assert.match(page, /165 反詐騙諮詢專線/);
  assert.match(page, /data-start="random"/);
});
