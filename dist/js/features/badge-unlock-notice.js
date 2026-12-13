import { escapeHtml } from "../core/dom.js?v=20261212";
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
    notice.classList.remove("is-visible");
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
      notice.classList.add("is-visible");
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

  // Badges are announced only after a correct answer, so a wrong answer never
  // shows "答錯了" and a reward on the same screen. Badges earned on a wrong
  // answer wait for the next correct one.
  const announcedBadges = new Set();
  window.addEventListener("vault:result-saved", (event) => {
    if (!event.detail?.correct || !exercisePages.includes(location.hash)) return;
    const badges = getPendingBadgeUnlocks().filter((badge) => !announcedBadges.has(badge.id));
    if (!badges.length) return;
    badges.forEach((badge) => announcedBadges.add(badge.id));

    hide();
    remaining = NOTICE_DURATION_MS;
    notice.classList.remove("is-participation");
    const title = "解鎖新勳章";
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
