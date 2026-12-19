import { reducedMotion } from "./comfort.js";
import { escapeHtml } from "../core/dom.js?v=20261212";
import { LEVEL_COUNT, clearLevelEvent, getLevelProgress } from "../core/levels.js?v=20261219-wallet";
import { markBadgesSeen } from "../core/store.js?v=nav-3";
import { badgeIcon } from "../components/badges.js?v=clear-rewards";
import { pixelIcon } from "../components/pixel-art.js?v=20261212";

function prizeDisplay(grade, badges) {
  const prizes = [
    ...(grade ? [{ art: pixelIcon("award", { size: 8 }), type: "wallet" }] : []),
    ...badges.map((badge) => ({ art: badgeIcon(badge.icon), type: "medal" })),
  ];
  // Keep the icons legible when several badges are collected at once. Every
  // prize starts at the chest, offset from its final slot in the display.
  const rows = Math.ceil(prizes.length / 4);
  const columns = Math.ceil(prizes.length / rows);
  const display = Array.from({ length: rows }, (_, row) => {
    const start = row * columns;
    const items = prizes.slice(start, start + columns);
    return `<span class="reward-claim-row" style="--from-row:${(rows - 1) / 2 - row}">
      ${items.map(({ art, type }, index) =>
        `<span class="reward-claim-prize prize-${type}" style="--reward-order:${start + index};--from-col:${(items.length - 1) / 2 - index}">${art}</span>`,
      ).join("")}
    </span>`;
  }).join("");
  return `<span class="reward-claim-prizes" style="--rows:${rows};--columns:${columns}">${display}</span>`;
}

export function renderRewardClaim({ themeId = "", grade, badges }) {
  if (!grade && !badges.length) return "";
  const wallet = grade ? `<div class="reward-claim-grade">
    <strong>${escapeHtml(grade.label)} · ${escapeHtml(grade.title)}</strong>
    <p>${escapeHtml(grade.note)}</p>
  </div>` : "";
  const medals = badges.length ? `<ul class="reward-claim-medals" aria-label="新勳章">
    ${badges.map((badge, index) => `<li data-claim-badge="${escapeHtml(badge.id)}" style="--reward-order:${index + Number(Boolean(grade))}">
      <span>${badgeIcon(badge.icon)}</span><strong>${escapeHtml(badge.title)}</strong>
    </li>`).join("")}
  </ul>` : "";
  return `<div class="reward-claim" role="dialog" aria-modal="true" aria-labelledby="reward-claim-title" aria-describedby="reward-claim-description"
    data-reward-claim data-reward-theme="${grade ? escapeHtml(themeId) : ""}" data-return-to="${grade ? "grade" : themeId ? "level" : "badges"}">
    <section class="reward-claim-card grade-${grade?.key || "medal"}">
      <div class="reward-claim-heading">
        <p class="reward-claim-kicker">${grade ? "三關通關" : "勳章解鎖"}${badges.length ? ` · ${badges.length} 枚新勳章` : ""}</p>
        <h2 id="reward-claim-title" tabindex="-1" aria-live="polite">${grade ? "過關獎勵" : "你的新勳章"}</h2>
      </div>
      <div class="reward-claim-stage" aria-hidden="true">
        <span class="reward-claim-rays"></span>
        <span class="reward-claim-treasure">
          <span class="reward-claim-lid"></span>
          <span class="reward-claim-lock">${pixelIcon("lock", { size: 6 })}</span>
        </span>
        <span class="reward-claim-sparks">${Array.from({ length: 12 }, (_, i) => `<i style="--spark:${i}"></i>`).join("")}</span>
        ${prizeDisplay(grade, badges)}
      </div>
      <p id="reward-claim-description">${grade ? "打開寶箱，領取過關獎勵。" : `打開寶箱，收藏 ${badges.length} 枚新勳章。`}</p>
      <div class="reward-claim-result" id="reward-claim-result" hidden>${wallet}${medals}</div>
      <div class="reward-claim-actions">
        <button type="button" class="primary" data-open-reward>領取獎勵</button>
        <button type="button" class="primary" data-close-reward hidden>繼續</button>
        <button type="button" class="reward-claim-skip" data-skip-reward>略過動畫</button>
      </div>
    </section>
  </div>`;
}

function badgeIds(dialog) {
  return [...dialog.querySelectorAll("[data-claim-badge]")].map((item) => item.dataset.claimBadge);
}

function acknowledge(dialog) {
  markBadgesSeen(badgeIds(dialog));
  const theme = dialog.dataset.rewardTheme;
  if (theme && getLevelProgress(theme)?.lastEvent === `cleared-${LEVEL_COUNT}`) clearLevelEvent(theme);
}

// Wait for the actual effects, including each prize's individual delay.
// A cancelled effect (skip or a motion preference change) also settles.
function waitForMotion(root) {
  const animations = root.getAnimations?.({ subtree: true }) || [];
  const finite = animations.filter(({ effect }) => effect?.getTiming().iterations !== Infinity);
  return Promise.allSettled(finite.map((animation) => animation.finished));
}

async function reveal(dialog, instant) {
  if (!dialog.isConnected || dialog.classList.contains("is-claimed")) return;
  const card = dialog.querySelector(".reward-claim-card");
  const title = dialog.querySelector("h2");
  const result = dialog.querySelector(".reward-claim-result");
  const next = dialog.querySelector("[data-close-reward]");
  const before = card.getBoundingClientRect().top;
  dialog.classList.toggle("is-instant", instant);
  dialog.classList.add("is-claimed");
  dialog.classList.remove("is-opening");
  acknowledge(dialog);
  title.textContent = dialog.dataset.rewardTheme ? "獎勵已領取！" : "勳章已收藏！";
  dialog.querySelector("#reward-claim-description").hidden = true;
  dialog.setAttribute("aria-describedby", result.id);
  title.setAttribute("aria-describedby", result.id);
  result.hidden = false;
  dialog.querySelector("[data-open-reward]").hidden = true;
  dialog.querySelector("[data-skip-reward]").hidden = true;
  next.hidden = false;
  next.disabled = !instant;
  card.scrollTop = 0;
  if (result.scrollHeight > result.clientHeight) result.tabIndex = 0;
  title.focus({ preventScroll: true });
  if (instant) return;

  // Ease the stage into its new position when the list changes the card height.
  const shift = before - card.getBoundingClientRect().top;
  if (shift && card.animate) {
    const move = card.animate([{ translate: `0 ${shift}px` }, { translate: "0 0" }], { duration: 260, easing: "ease-out" });
    move.id = "game-motion:reward";
  }
  await waitForMotion(result);
  next.disabled = false;
}

async function openChest(dialog) {
  if (dialog.classList.contains("is-opening") || dialog.classList.contains("is-claimed")) return;
  if (reducedMotion()) return reveal(dialog, true);
  const open = dialog.querySelector("[data-open-reward]");
  dialog.classList.add("is-opening");
  dialog.querySelector("h2").focus({ preventScroll: true });
  open.disabled = true;
  open.textContent = "領取中…";
  const stage = dialog.querySelector(".reward-claim-stage");
  const pauseWhenHidden = () => stage.classList.toggle("is-paused", document.hidden);
  document.addEventListener("visibilitychange", pauseWhenHidden);
  await waitForMotion(stage);
  document.removeEventListener("visibilitychange", pauseWhenHidden);
  if (dialog.classList.contains("is-opening")) reveal(dialog, reducedMotion());
}

async function closeClaim(dialog, syncModalAccessibility) {
  if (!dialog.classList.contains("is-claimed") || dialog.classList.contains("is-closing")) return;
  dialog.classList.add("is-closing");
  if (!dialog.classList.contains("is-instant") && !reducedMotion()) await waitForMotion(dialog);
  if (!dialog.isConnected) return;
  const targets = {
    grade: "#level-result-title",
    level: ".level-board h2",
    badges: ".results-badges h2",
  };
  const target = document.querySelector(targets[dialog.dataset.returnTo]) || document.querySelector("#main");
  if (dialog.dataset.returnTo === "badges") {
    const collected = new Set(badgeIds(dialog));
    for (const badge of document.querySelectorAll(".reward-badge")) {
      if (collected.has(badge.dataset.badgeId)) badge.classList.add("just-collected");
    }
  }
  dialog.remove();
  syncModalAccessibility();
  target?.setAttribute("tabindex", "-1");
  target?.focus();
  dialog.dispatchEvent(new Event("vault:reward-closed"));
}

export function initRewardClaim(syncModalAccessibility) {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-reward], [data-skip-reward], [data-close-reward]");
    const dialog = button?.closest("[data-reward-claim]");
    if (!dialog || button.disabled || button.hidden) return;
    if (button.hasAttribute("data-skip-reward")) reveal(dialog, true);
    else if (button.hasAttribute("data-open-reward")) openChest(dialog);
    else closeClaim(dialog, syncModalAccessibility);
  });
}
