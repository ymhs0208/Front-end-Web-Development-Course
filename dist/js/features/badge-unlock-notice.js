import { escapeHtml } from "../core/dom.js?v=nav-3";
import { getPendingBadgeUnlocks } from "../core/store.js?v=nav-3";
import { badgeIcon } from "../components/badges.js?v=clear-rewards";

const exercisePages = ["#exercise", "#explanation", "#shop"];
const NOTICE_DURATION_MS = 5000;
const VISIBLE_FRACTION = .35;

export function initBadgeUnlockNotice() {
  const main = document.querySelector("#main");
  const notice = document.querySelector("#badgeUnlockNotice");
  const announcement = document.querySelector("#badgeUnlockAnnouncement");
  let message = "";
  let announced = false;
  let visible = false;
  let hideTimer;
  let shownAt = 0;
  let remaining = NOTICE_DURATION_MS;

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= VISIBLE_FRACTION;
    updateTimer();
  }, { threshold: VISIBLE_FRACTION });

  function pauseTimer() {
    if (hideTimer === undefined) return;
    clearTimeout(hideTimer);
    hideTimer = undefined;
    remaining = Math.max(0, remaining - (performance.now() - shownAt));
  }

  function hide() {
    const restoreFocus = notice.contains(document.activeElement);
    const details = notice.previousElementSibling?.querySelector(":scope > summary");
    pauseTimer();
    visibility.unobserve(notice);
    visible = false;
    notice.hidden = true;
    notice.remove();
    message = "";
    announced = false;
    announcement.textContent = "";
    if (restoreFocus) {
      const target = details || main.querySelector(".answer-summary-actions button, .wrong-answer-explanation button[data-next]") || main;
      target.focus();
    }
  }

  function updateTimer() {
    if (!message || notice.hidden || !notice.isConnected || !visible || notice.closest("[inert]") || document.hidden) {
      pauseTimer();
      return;
    }
    if (!announced) {
      announcement.textContent = message;
      announced = true;
    }
    if (hideTimer === undefined) {
      shownAt = performance.now();
      hideTimer = setTimeout(hide, remaining);
    }
  }

  function placeInResult() {
    if (!message) return;
    if (!exercisePages.includes(location.hash)) {
      hide();
      return;
    }
    const summary = main.querySelector(".answer-summary:has(.answer-summary-actions)");
    const details = summary?.parentElement.querySelectorAll(":scope > .answer-details");
    const anchor = details?.[details.length - 1] || summary || main.querySelector(".wrong-answer-explanation");
    if (!anchor) {
      if (!notice.hidden) hide();
      return;
    }
    if (anchor.nextElementSibling !== notice) {
      visibility.unobserve(notice);
      visible = false;
      pauseTimer();
      anchor.after(notice);
      notice.hidden = false;
      visibility.observe(notice);
    }
    updateTimer();
  }

  new MutationObserver(placeInResult).observe(main, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["inert"],
  });

  window.addEventListener("vault:result-saved", (event) => {
    const ids = event.detail?.unlockedBadgeIds;
    if (!ids?.length || !exercisePages.includes(location.hash)) return;
    const badges = getPendingBadgeUnlocks().filter((badge) => ids.includes(badge.id));
    if (!badges.length) return;

    hide();
    remaining = NOTICE_DURATION_MS;
    notice.classList.toggle("is-participation", !event.detail.correct);
    const title = event.detail.correct ? "解鎖新勳章" : "新練習勳章";
    const names = badges.map((badge) => badge.title).join("、");
    message = `${title}：${names}`;
    notice.innerHTML = `<div class="badge-unlock-panel">
      <span class="badge-unlock-icon" aria-hidden="true">${badgeIcon("medal")}</span>
      <strong class="badge-unlock-title">${title}</strong>
      <p class="badge-unlock-names">${escapeHtml(names)}</p>
      <button type="button" class="badge-unlock-dismiss" aria-label="收起勳章提醒">收起</button>
    </div>`;
    requestAnimationFrame(placeInResult);
  });

  document.addEventListener("visibilitychange", updateTimer);
  window.addEventListener("hashchange", placeInResult);
  notice.addEventListener("click", (event) => {
    if (event.target.closest(".badge-unlock-dismiss")) hide();
  });
}
