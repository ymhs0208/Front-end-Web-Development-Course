import { reducedMotion } from "./comfort.js";
import { escapeHtml } from "../core/dom.js?v=20261212";
import { LEVEL_COUNT, clearLevelEvent, getLevelProgress } from "../core/levels.js?v=shared-wallet";
import { markBadgesSeen } from "../core/store.js?v=nav-3";
import { badgeIcon } from "../components/badges.js?v=clear-rewards";
import { pixelIcon } from "../components/pixel-art.js?v=20261212";

export function renderRewardClaim({ themeId = "", grade, badges }) {
  if (!grade && !badges.length) return "";
  const wallet = grade ? `<div class="reward-claim-grade">
    <strong>${escapeHtml(grade.label)}</strong>
    <p>${escapeHtml(grade.title)} · ${escapeHtml(grade.note)}</p>
  </div>` : "";
  const medals = badges.length ? `<ul class="reward-claim-medals" aria-label="新勳章">
    ${badges.map((badge, index) => `<li data-claim-badge="${escapeHtml(badge.id)}" style="--reward-order:${index + Number(Boolean(grade))}">
      <span>${badgeIcon(badge.icon)}</span><strong>${escapeHtml(badge.title)}</strong>
    </li>`).join("")}
  </ul>` : "";
  const prizes = [
    ...(grade ? [{ art: pixelIcon("award", { size: 8 }), type: "wallet" }] : []),
    ...badges.map((badge) => ({ art: badgeIcon(badge.icon), type: "medal" })),
  ];
  const stagePrizes = prizes.map(({ art, type }, index) =>
    `<span class="reward-claim-prize prize-${type}" style="--reward-order:${index};--reward-from:${(prizes.length - 1) / 2 - index}">${art}</span>`,
  ).join("");
  return `<div class="reward-claim" role="dialog" aria-modal="true" aria-labelledby="reward-claim-title" aria-describedby="reward-claim-description"
    data-reward-claim data-reward-theme="${grade ? escapeHtml(themeId) : ""}" data-return-to="${grade ? "grade" : themeId ? "level" : "badges"}">
    <section class="reward-claim-card grade-${grade?.key || "medal"}">
      <p class="reward-claim-kicker">${grade ? "三關通關" : "勳章解鎖"}</p>
      <h2 id="reward-claim-title" tabindex="-1">${grade ? "過關獎勵" : "你的新勳章"}</h2>
      <div class="reward-claim-stage${badges.length ? " has-medals" : ""}" aria-hidden="true">
        <span class="reward-claim-rays"></span><span class="reward-claim-treasure"></span>
        <span class="reward-claim-lock">${pixelIcon("lock", { size: 6 })}</span>
        <span class="reward-claim-prizes" style="--prize-count:${prizes.length}">${stagePrizes}</span>
        <span class="reward-claim-sparks">${Array.from({ length: 8 }, () => "<i></i>").join("")}</span>
      </div>
      <p id="reward-claim-description">${grade ? "打開寶箱，領取你的過關獎勵。" : "打開寶箱，把新勳章收入收藏。"}</p>
      <div class="reward-claim-result" hidden>${wallet}${medals}</div>
      <div class="reward-claim-actions">
        <button type="button" class="primary" data-open-reward>領取獎勵</button>
        <button type="button" class="primary" data-close-reward hidden>繼續</button>
        <button type="button" class="reward-claim-skip" data-skip-reward>略過動畫</button>
      </div>
    </section>
  </div>`;
}

function acknowledge(dialog) {
  markBadgesSeen([...dialog.querySelectorAll("[data-claim-badge]")].map((item) => item.dataset.claimBadge));
  const theme = dialog.dataset.rewardTheme;
  if (theme && getLevelProgress(theme)?.lastEvent === `cleared-${LEVEL_COUNT}`) clearLevelEvent(theme);
}

function finishCelebration(dialog) {
  const skip = dialog.querySelector("[data-skip-reward]");
  if (document.activeElement === skip) dialog.querySelector("[data-close-reward]").focus();
  skip.hidden = true;
}

export function initRewardClaim(syncModalAccessibility) {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-reward], [data-skip-reward], [data-close-reward]");
    const dialog = button?.closest("[data-reward-claim]");
    if (!dialog) return;
    if (!button.hasAttribute("data-close-reward")) {
      const skip = button.hasAttribute("data-skip-reward");
      if (dialog.classList.contains("is-claimed")) {
        if (skip) {
          dialog.classList.add("is-instant");
          finishCelebration(dialog);
        }
        return;
      }
      acknowledge(dialog);
      const instant = skip || reducedMotion();
      if (instant) dialog.classList.add("is-instant");
      dialog.classList.add("is-claimed");
      const title = dialog.querySelector("h2");
      title.textContent = dialog.dataset.rewardTheme ? "獎勵已領取！" : "勳章已收藏！";
      dialog.querySelector("#reward-claim-description").hidden = true;
      dialog.removeAttribute("aria-describedby");
      dialog.querySelector(".reward-claim-result").hidden = false;
      dialog.querySelector("[data-close-reward]").hidden = false;
      dialog.querySelector("[data-open-reward]").hidden = true;
      dialog.querySelector(".reward-claim-card").scrollTop = 0;
      title.focus({ preventScroll: true });
      if (instant) finishCelebration(dialog);
      else {
        const animations = dialog.getAnimations?.({ subtree: true }) || [];
        Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
          if (dialog.isConnected) finishCelebration(dialog);
        });
      }
      return;
    }
    const targets = {
      grade: "#level-result-title",
      level: ".level-board h2",
      badges: ".results-badges h2",
    };
    const target = document.querySelector(targets[dialog.dataset.returnTo]) || document.querySelector("#main");
    dialog.remove();
    syncModalAccessibility();
    target?.setAttribute("tabindex", "-1");
    target?.focus();
  });
}
