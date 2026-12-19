import test from "node:test";
import assert from "node:assert/strict";
import { createWrongAnswerSound, WRONG_POPUP_SELECTOR } from "../dist/js/features/wrong-answer-sound.js";
import { renderWrongAnswerModal, renderBankruptcyModal } from "../dist/js/features/branch-chat.js";

test("HEE HEE plays once when a wrong-answer popup opens, not on re-renders", () => {
  const played = [];
  class FakeAudio { constructor(src) { this.src = src; } play() { played.push(this.src); return Promise.resolve(); } }
  const sound = createWrongAnswerSound({ AudioConstructor: FakeAudio });
  assert.equal(sound.sync(false), false);
  assert.equal(sound.sync(true), true);
  assert.equal(sound.sync(true), false); // same popup re-rendered
  assert.equal(sound.sync(false), false); // dismissed
  assert.equal(sound.sync(true), true); // next wrong answer
  assert.equal(played.length, 2);
  assert.match(played[0], /assets\/wrong-hee-hee\.mp3$/);
});

test("the selector matches the wrong-answer and out-of-money popups", () => {
  const attrs = WRONG_POPUP_SELECTOR.match(/data-[\w-]+/g);
  for (const html of [renderWrongAnswerModal(100, { balance: 900 }), renderBankruptcyModal({ loss: 100 })])
    assert.ok(attrs.some((a) => html.includes(a)));
});

test("no Audio support is ignored quietly", () => {
  assert.equal(createWrongAnswerSound({ AudioConstructor: undefined }).sync(true), true);
});
