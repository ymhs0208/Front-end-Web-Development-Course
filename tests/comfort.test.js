import test from "node:test";
import assert from "node:assert/strict";
import { demoContent } from "../dist/js/features/demo.js";
import { comfortControls, initComfort, reducedMotion } from "../dist/js/features/comfort.js";
import { createPhoneRingtone, createCallRingtone } from "../dist/js/features/call-ringtone.js";
import { playSceneMotion } from "../dist/js/features/game-motion.js";
import { scrollToControl } from "../dist/js/core/dom.js";

test("demo lets players retry, finish, and replay without starting a scored level", () => {
  for (const [step, next] of Object.entries({read:["choose"], choose:["retry","safe"], retry:["choose"], safe:["read"]})) {
    const html = demoContent(step);
    assert.match(html, /data-demo-read/);
    assert.equal(html.match(/class="lit"/g).length, step === "safe" ? 3 : step === "read" ? 1 : 2);
    assert.deepEqual([...html.matchAll(/data-demo="(\w+)"/g)].map(m => m[1]), next);
    assert.doesNotMatch(html, /data-start|data-level-start|data-scene-action/);
  }
  assert.match(demoContent("safe"), /通訊錄/);
  assert.match(demoContent("retry"), /答錯了/);
  assert.match(demoContent("safe"), /答對了/);
});

test("comfort controls respect system motion, suppress effects and mute both call types", () => {
  let change, system = true, plays = 0, animations = 0;
  globalThis.window = {
    matchMedia: () => ({matches:system}),
    Audio: class { play() { plays++; } }
  };
  globalThis.document = {
    documentElement: {classList:{toggle(){}}},
    querySelector: () => null,
    addEventListener: (_, handler) => { change = handler; }
  };
  const set = (comfort, checked) => change({target:{dataset:{comfort},checked}});
  try {
    initComfort();
    assert.match(comfortControls(), /checked disabled/);
    const scroll = [];
    const target = { scrollIntoView: ({behavior}) => scroll.push(behavior) };
    scrollToControl(target);
    system = false;
    assert.equal(reducedMotion(), false);
    scrollToControl(target);
    set("still", true);
    scrollToControl(target);
    assert.deepEqual(scroll, ["instant", "smooth", "instant"]);
    const root = {querySelectorAll: () => [{animate(){animations++;return {};}}]};
    playSceneMotion(root, "challenge");
    assert.equal(animations, 0);
    set("still", false);
    playSceneMotion(root, "challenge");
    assert.ok(animations > 0);
    for (const ring of [createPhoneRingtone(),createCallRingtone()]) {
      set("quiet", true);
      const before = plays;
      ring.start();
      ring.playDecline();
      assert.equal(plays, before);
      set("quiet", false);
      ring.start();
      assert.equal(plays, before + 1);
      ring.stop();
    }
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
});
