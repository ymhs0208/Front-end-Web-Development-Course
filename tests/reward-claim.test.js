import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as nextTick } from "node:timers/promises";
import { gradeFor } from "../dist/js/core/levels.js";
import { initRewardClaim, renderRewardClaim } from "../dist/js/features/reward-claim.js";

test("every wallet and badge gets a distinct slot, with no more than four prizes per row", () => {
  const badges = Array.from({ length: 7 }, (_, i) => ({ id: String(i), icon: "star", title: "勳章" }));
  assert.equal(renderRewardClaim({ badges: [] }), "");
  for (const grade of [null, gradeFor(1000, 1000)]) {
    for (let count = grade ? 0 : 1; count <= badges.length; count++) {
      const html = renderRewardClaim({ grade, badges: badges.slice(0, count) });
      const total = count + Number(Boolean(grade));
      const orders = [...html.matchAll(/class="reward-claim-prize prize-\w+" style="--reward-order:(\d+)/g)];
      assert.deepEqual(orders.map((match) => Number(match[1])), Array.from({ length: total }, (_, i) => i));
      assert.equal(html.match(/class="reward-claim-row"/g).length, Math.ceil(total / 4));
      assert.equal((html.match(/data-claim-badge=/g) || []).length, count);
      assert.match(html, /data-close-reward hidden/);
    }
  }
});

function animation() {
  let finish;
  const finished = new Promise((resolve) => { finish = resolve; });
  return { finished, finish };
}

// Control animation completion explicitly so these tests never depend on wall time.
function claimFixture(t) {
  let click;
  const previous = globalThis.document;
  globalThis.document = {
    addEventListener(type, handler) { if (type === "click") click = handler; },
    removeEventListener() {},
  };
  t.after(() => { globalThis.document = previous; });
  const classes = new Set();
  const first = animation(), last = animation(), receipt = animation();
  const parts = {
    ".reward-claim-stage": { getAnimations: () => [first, last] },
    ".reward-claim-card": { getBoundingClientRect: () => ({ top: 10 }) },
    ".reward-claim-result": { hidden: true, getAnimations: () => [receipt] },
    "#reward-claim-description": {},
    h2: { focus() {}, setAttribute() {} },
  };
  const dialog = {
    isConnected: true,
    dataset: {},
    setAttribute() {},
    classList: {
      contains: (name) => classes.has(name),
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      toggle: (name, on) => on ? classes.add(name) : classes.delete(name),
    },
    querySelector: (selector) => parts[selector],
    querySelectorAll: () => [],
  };
  const button = (action) => {
    const name = "data-" + action + "-reward";
    const control = {
      hidden: action === "close",
      closest: (selector) => selector === "[data-reward-claim]" ? dialog : control,
      hasAttribute: (key) => key === name,
      click: () => click({ target: control }),
    };
    parts["[" + name + "]"] = control;
    return control;
  };
  initRewardClaim();
  return { dialog, first, last, receipt, open: button("open"), skip: button("skip"), next: button("close") };
}

test("a second click cannot bypass the final prize or the results animation", async (t) => {
  const { first, last, receipt, open, skip, next } = claimFixture(t);
  open.click();
  open.click();
  first.finish();
  await nextTick();
  assert.ok(next.hidden);
  assert.ok(!skip.hidden);
  last.finish();
  await nextTick();
  assert.ok(skip.hidden && !next.hidden && next.disabled);
  receipt.finish();
  await nextTick();
  assert.equal(next.disabled, false);
});

test("skipping an opening immediately settles the same reward, even when animations finish later", async (t) => {
  const { dialog, first, last, open, skip, next } = claimFixture(t);
  open.click();
  skip.click();
  assert.ok(!next.hidden && !next.disabled && skip.hidden);
  first.finish();
  last.finish();
  await nextTick();
  assert.ok(dialog.classList.contains("is-instant"));
  assert.ok(!next.disabled);
});

test("leaving during opening does not acknowledge an unseen reward", async (t) => {
  const { dialog, open, first, last, next } = claimFixture(t);
  open.click();
  dialog.isConnected = false;
  first.finish();
  last.finish();
  await nextTick();
  assert.ok(next.hidden);
  assert.ok(!dialog.classList.contains("is-claimed"));
});
