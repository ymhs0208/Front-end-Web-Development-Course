import { toast } from "./components/notifications.js?v=nav-3";
import { loadState, resetProgress } from "./core/store.js?v=nav-3";
import { createRouter } from "./core/router.js?v=rp-20261201";
import { initAccessibility } from "./features/accessibility.js?v=nav-3";
import { createExerciseController } from "./features/exercise.js?v=rp-full-20261201";
import { initIntegration } from "./features/integration.js?v=nav-3";
import { exportProgress } from "./features/export.js?v=nav-3";
import { resetAllLevels, resetLevels } from "./core/levels.js?v=nav-3";
import { initPointerFx } from "./features/pointer-fx.js?v=nav-3";
import { createShopController } from "./features/fake-shop.js?v=nav-3";

loadState(toast);
let router;
const exercise = createExerciseController({ refresh: () => router.render() });
const shop = createShopController();
router = createRouter(exercise, shop);
initAccessibility();
initPointerFx();
// 返回 / 回首頁 while a practice is open asks first: leaving restarts that level.
function practiceOpen() {
  const hash = location.hash;
  if (hash === "#shop") return shop.getSession() ? "shop" : null;
  if (hash === "#exercise" || hash === "#explanation") return exercise.getSession() ? "exercise" : null;
  return null;
}
let leaveDestination = null;
function openLeaveDialog(destination) {
  if (document.querySelector("[data-leave-dialog]")) return;
  const kind = practiceOpen();
  const level = kind === "shop" ? shop.getSession()?.level : exercise.getSession()?.level;
  leaveDestination = destination;
  const title = level ? `要離開第 ${level} 關嗎？` : "要離開練習嗎？";
  const text = level
    ? "離開後，這一關下次要從頭開始。答錯已經扣掉的錢不會退回。"
    : "離開後，這次的作答不會保留，之後可以再練習。";
  document.body.insertAdjacentHTML("beforeend", `<div class="bankrupt-overlay reset-overlay" data-leave-dialog role="dialog" aria-modal="true" aria-labelledby="leave-title" aria-describedby="leave-desc"><section class="bankrupt-dialog reset-dialog"><p class="bankrupt-kicker">即將離開${level ? "關卡" : "練習"}</p><h2 id="leave-title">${title}</h2><p id="leave-desc">${text}</p><div class="reset-actions"><button type="button" class="primary" data-leave-stay>繼續作答</button><button type="button" class="secondary leave-confirm" data-leave-go>離開${level ? "關卡" : "練習"}</button></div></section></div>`);
  document.querySelector("[data-leave-stay]")?.focus();
}
function closeLeaveDialog() {
  document.querySelector("[data-leave-dialog]")?.remove();
}
function leavePractice(destination) {
  const kind = practiceOpen();
  if (kind === "shop") shop.leaveLevel();
  else if (kind === "exercise") exercise.leaveLevel();
  if (destination && destination !== "leave") location.hash = destination;
}
function goBack() {
  const target = router.backTarget();
  if (!target) return;
  if (target === "leave") {
    if (practiceOpen()) openLeaveDialog("leave");
    else location.hash = "#practice";
    return;
  }
  location.hash = target;
}
document.querySelector("#navBack")?.addEventListener("click", goBack);
document.querySelector(".header-brand")?.addEventListener("click", (event) => {
  if (!practiceOpen()) return;
  event.preventDefault();
  openLeaveDialog("#home");
});
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-leave-stay]")) closeLeaveDialog();
  else if (event.target.closest("[data-leave-go]")) {
    const destination = leaveDestination;
    closeLeaveDialog();
    leavePractice(destination);
  }
});
document.addEventListener("keydown", (event) => {
  const dialog = document.querySelector("[data-leave-dialog]");
  if (!dialog) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeLeaveDialog();
  } else if (event.key === "Tab") {
    const buttons = [...dialog.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    event.preventDefault();
    buttons[(index + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length]?.focus();
  }
});

// Confirmation before "重置進度" (it cannot be undone). Focus starts on 取消 to avoid accidents.
let resetReturnFocus = null;
function openResetDialog() {
  if (document.querySelector("[data-reset-dialog]")) return;
  resetReturnFocus = document.activeElement;
  document.body.insertAdjacentHTML("beforeend", `<div class="bankrupt-overlay reset-overlay" data-reset-dialog role="dialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-desc"><section class="bankrupt-dialog reset-dialog"><p class="bankrupt-kicker">重置進度</p><h2 id="reset-title">確定要重置所有進度嗎？</h2><p id="reset-desc">三個主題的關卡、錢包、最佳成績和勳章都會清空，從第 1 關重新開始。這個動作不能復原。字體和朗讀設定會保留。</p><div class="reset-actions"><button type="button" class="secondary" data-reset-cancel>取消</button><button type="button" class="primary reset-confirm" data-reset-confirm>確定重置</button></div></section></div>`);
  document.querySelector("[data-reset-cancel]")?.focus();
}
function closeResetDialog() {
  document.querySelector("[data-reset-dialog]")?.remove();
  resetReturnFocus?.focus?.({ preventScroll: true });
}
document.addEventListener("keydown", (event) => {
  const dialog = document.querySelector("[data-reset-dialog]");
  if (!dialog) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeResetDialog();
  } else if (event.key === "Tab") {
    const buttons = [...dialog.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    event.preventDefault();
    buttons[(index + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length]?.focus();
  }
});

// "回到最上面": shows after scrolling down a little, scrolls smoothly back to the top.
const toTop = document.querySelector("#toTop");
if (toTop) {
  const sync = () => {
    toTop.hidden = window.scrollY < 320;
  };
  window.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("hashchange", () => window.requestAnimationFrame(sync));
  toTop.addEventListener("click", () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    document.querySelector(".header-brand")?.focus({ preventScroll: true });
  });
  sync();
}
initIntegration(exercise, shop);
router.init();

// One application event boundary; each feature owns its implementation.
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.levelStart) {
    const level = Number(button.dataset.level);
    const options = { replay: button.dataset.replay === "1" };
    if (button.dataset.levelStart === "shop") shop.startLevel(level, options);
    else exercise.startLevel(button.dataset.levelStart, level, options);
    return;
  }
  if (button.hasAttribute("data-reset-progress")) {
    openResetDialog();
    return;
  }
  if (button.hasAttribute("data-reset-cancel")) {
    closeResetDialog();
    return;
  }
  if (button.hasAttribute("data-reset-confirm")) {
    resetProgress();
    resetAllLevels();
    try {
      sessionStorage.removeItem("vault-exercise-v1");
      sessionStorage.removeItem("vault-shop-session-v1");
    } catch {}
    closeResetDialog();
    router.render();
    toast("已重置進度，可以從第 1 關重新開始。");
    return;
  }
  if (button.dataset.levelReset) {
    resetLevels(button.dataset.levelReset, "restart");
    router.render();
    return;
  }
  if (button.hasAttribute("data-home")) {
    exercise.close();
    location.hash = "home";
  } else if (button.dataset.shopAction)
    shop.action(button.dataset.shopAction, button.dataset);
  else if (button.dataset.start === "shop") shop.start();
  else if (button.dataset.start) exercise.start(button.dataset.start);
  else if (button.dataset.question)
    exercise.start(null, button.dataset.question);
  else if (button.hasAttribute("data-reader-next")) exercise.reader("next");
  else if (button.hasAttribute("data-reader-back")) exercise.reader("back");
  else if (button.hasAttribute("data-reader-previous"))
    exercise.reader("previous");
  else if (button.hasAttribute("data-wrong-answer-dismiss"))
    exercise.dismissWrongAnswer();
  else if (button.hasAttribute("data-bankrupt-dismiss"))
    exercise.dismissBankruptcy();
  else if (button.dataset.sceneAction)
    exercise.sceneAction(button.dataset.sceneAction);
  else if (button.hasAttribute("data-answer"))
    exercise.answer(Number(button.dataset.answer));
  else if (button.hasAttribute("data-next")) exercise.next();
  else if (button.hasAttribute("data-close")) exercise.close();
  else if (button.dataset.finish) {
    exercise.close();
    location.hash = button.dataset.finish;
  } else if (button.hasAttribute("data-read")) exercise.read();
  else if (button.id === "exportBtn") exportProgress();
});

document.addEventListener("input", (event) => {
  if (event.target.matches?.("[data-chat-input]"))
    exercise.setChatDraft(event.target.value);
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest?.("[data-chat-compose-form]");
  if (!form) return;
  event.preventDefault();
  exercise.sendChatMessage(form.querySelector("[data-chat-input]")?.value || "");
});

document.addEventListener("keydown", (event) => {
  const modal = document.querySelector("[data-wrong-answer-modal]");
  if (!modal) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
  } else if (event.key === "Tab") {
    event.preventDefault();
    modal.querySelector("[data-wrong-answer-dismiss]")?.focus({ preventScroll: true });
  }
}, true);
