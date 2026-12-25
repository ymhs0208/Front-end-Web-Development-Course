import { reducedMotion } from "./features/comfort.js";
import { toast } from "./components/notifications.js?v=nav-3";
import { toggleStreetMascot } from "./pages/home.js?v=20261212b";
import { scrollToControl } from "./core/dom.js?v=20261212";
import { loadState, resetProgress } from "./core/store.js?v=nav-3";
import { createRouter } from "./core/router.js?v=20261225-header";
import { initAccessibility } from "./features/accessibility.js?v=20261212b";
import { initModalAccessibility } from "./features/modal-accessibility.js?v=clear-verdict";
import { initRewardClaim } from "./features/reward-claim.js?v=20261213-rewards";
import { initBadgeUnlockNotice } from "./features/badge-unlock-notice.js?v=20261213-rewards";
import { createExerciseController } from "./features/exercise.js?v=20261219-wallet";
import { initIntegration } from "./features/integration.js?v=nav-3";
import { exportProgress } from "./features/export.js?v=nav-3";
import { STARTING_MONEY, formatMoney } from "./core/money.js?v=welcome-wallet";
import { resetAllLevels, resetLevels } from "./core/levels.js?v=20261219-wallet";
import { initComfort } from "./features/comfort.js";
import { initDemo } from "./features/demo.js";
import { initAnswerDetails } from "./features/answer-details.js";
import { createShopController } from "./features/fake-shop.js?v=20261219-wallet";
import { initWrongAnswerSound } from "./features/wrong-answer-sound.js";

loadState(toast);
let router;
const exercise = createExerciseController({ refresh: () => router.render() });
const shop = createShopController();
router = createRouter(exercise, shop);
initAccessibility();
initComfort();
initDemo();
initAnswerDetails();
const syncModalAccessibility = initModalAccessibility();
initRewardClaim(syncModalAccessibility);
initBadgeUnlockNotice();
initWrongAnswerSound();
document.querySelector(".skip")?.addEventListener("click", (event) => {
  event.preventDefault();
  const main = document.querySelector("#main");
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
});
// A solved level is saved already. Ongoing rounds can also be paused in this tab.
function practiceOpen() {
  const hash = location.hash;
  if (hash === "#shop") return shop.getSession()?.complete === false ? "shop" : null;
  if (hash === "#exercise" || hash === "#explanation") return exercise.getSession()?.complete === false ? "exercise" : null;
  return null;
}
let leaveDestination = null;
let leaveReturnFocus = null;
function openLeaveDialog(destination, trigger) {
  if (document.querySelector("[data-leave-dialog]")) return;
  const kind = practiceOpen();
  if (kind === "exercise") {
    exercise.settleReply();
    if (document.querySelector("#quizBody .wallet-reminder-overlay")) return;
  }
  const session = kind === "shop" ? shop.getSession() : exercise.getSession();
  const { level, correct, randomPractice } = session;
  if (level && correct === true) {
    leavePractice(destination);
    return;
  }
  if (kind === "exercise") exercise.suspendTimers();
  leaveDestination = destination;
  leaveReturnFocus = trigger;
  const title = level ? `要離開第 ${level} 關嗎？` : "要先休息嗎？";
  const text = randomPractice
    ? `現在是第 ${session.index + 1} 題。先休息請保留這個分頁，回首頁按「繼續練習」。結束這輪仍會保留作答紀錄。`
    : level ? "離開後，下次要從這一關的開頭再玩。我的錢包已扣的錢不會退回。"
    : "已作答的紀錄會保留，下次再玩會從頭開始。";
  document.body.insertAdjacentHTML("beforeend", `<div class="bankrupt-overlay reset-overlay" data-leave-dialog role="dialog" aria-modal="true" aria-labelledby="leave-title" aria-describedby="leave-desc">
    <section class="bankrupt-dialog reset-dialog">
      <h2 id="leave-title">${title}</h2><p id="leave-desc">${text}</p>
      <div class="reset-actions">
        <button type="button" class="primary" data-leave-stay>繼續作答</button>
        ${randomPractice ? '<button type="button" class="secondary" data-leave-pause>先休息，回首頁</button>' : ""}
        <button type="button" class="secondary leave-confirm" data-leave-go>${level ? "離開關卡" : "結束這輪"}</button>
      </div>
    </section></div>`);
  document.querySelector("[data-leave-stay]")?.focus();
}
function closeLeaveDialog(restoreFocus) {
  document.querySelector("[data-leave-dialog]")?.remove();
  if (restoreFocus && practiceOpen() === "exercise") exercise.render();
  syncModalAccessibility();
  if (restoreFocus) leaveReturnFocus?.focus({ preventScroll: true });
  leaveReturnFocus = null;
}
function leavePractice(destination) {
  const kind = practiceOpen();
  const target = destination === "leave" ? undefined : destination;
  if (kind === "shop") shop.leaveLevel(target);
  else if (kind === "exercise") exercise.leaveLevel(target);
}
function goBack(event) {
  const target = router.backTarget();
  if (!target) return;
  if (target === "leave") {
    if (practiceOpen()) openLeaveDialog("leave", event.currentTarget);
    else location.hash = "#practice";
    return;
  }
  location.hash = target;
}
document.querySelector("#navBack")?.addEventListener("click", goBack);
for (const link of document.querySelectorAll("[data-header-home], .footer-brand")) {
  link.addEventListener("click", (event) => {
    if (!practiceOpen()) return;
    event.preventDefault();
    openLeaveDialog("#home", event.currentTarget);
  });
}
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-leave-stay]")) closeLeaveDialog(true);
  else if (event.target.closest("[data-leave-pause]")) {
    closeLeaveDialog(false);
    location.hash = "#home";
  }
  else if (event.target.closest("[data-leave-go]")) {
    const destination = leaveDestination;
    closeLeaveDialog(false);
    leavePractice(destination);
  }
});

// Confirmation before "重置進度" (it cannot be undone). Focus starts on 取消 to avoid accidents.
let resetReturnFocus = null;
function openResetDialog(trigger) {
  if (document.querySelector("[data-reset-dialog]")) return;
  resetReturnFocus = trigger;
  document.body.insertAdjacentHTML("beforeend", `<div class="bankrupt-overlay reset-overlay" data-reset-dialog role="dialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-desc"><section class="bankrupt-dialog reset-dialog"><p class="bankrupt-kicker">重置進度</p><h2 id="reset-title">確定要重置所有進度嗎？</h2><p id="reset-desc">闖關紀錄、最佳成績和勳章會清除。各主題從第 1 關開始，共用錢包回到 ${formatMoney(STARTING_MONEY)}。這個動作不能復原。字體和朗讀設定會保留。</p><div class="reset-actions"><button type="button" class="secondary" data-reset-cancel>取消</button><button type="button" class="primary reset-confirm" data-reset-confirm>確定重置</button></div></section></div>`);
  document.querySelector("[data-reset-cancel]")?.focus();
}
function closeResetDialog(restoreFocus) {
  document.querySelector("[data-reset-dialog]")?.remove();
  syncModalAccessibility();
  if (restoreFocus) resetReturnFocus?.focus({ preventScroll: true });
  resetReturnFocus = null;
}

document.querySelector("#toTop")?.addEventListener("click", () => {
  const reduce = reducedMotion();
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  document.querySelector("[data-header-home]")?.focus({ preventScroll: true });
});
window.addEventListener("hashchange", () => {
  if (document.querySelector("[data-leave-dialog]")) closeLeaveDialog(false);
  if (document.querySelector("[data-reset-dialog]")) closeResetDialog(false);
});
initIntegration(exercise, shop);
router.init();

// One application event boundary; each feature owns its implementation.
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-mascot")) {
    toggleStreetMascot(button);
    return;
  }
  if (button.dataset.fontLevel) {
    const select = document.querySelector("#fontSizeSelect");
    if (select) {
      select.value = button.dataset.fontLevel;
      select.dispatchEvent(new Event("change"));
      router.render();
      document.querySelector(`[data-font-level="${button.dataset.fontLevel}"]`)?.focus({ preventScroll: true });
    }
    return;
  }
  if (button.dataset.levelStart) {
    const level = Number(button.dataset.level);
    const options = { replay: button.dataset.replay === "1" };
    if (button.dataset.levelStart === "shop") shop.startLevel(level, options);
    else exercise.startLevel(button.dataset.levelStart, level, options);
    return;
  }
  if (button.hasAttribute("data-reset-progress")) {
    openResetDialog(button);
    return;
  }
  if (button.hasAttribute("data-show-badges")) {
    const heading = document.querySelector("#results-badges-title");
    heading?.focus({ preventScroll: true });
    if (heading) scrollToControl(heading);
    return;
  }
  if (button.hasAttribute("data-reset-cancel")) {
    closeResetDialog(true);
    return;
  }
  if (button.hasAttribute("data-reset-confirm")) {
    exercise.discard();
    shop.discard();
    resetProgress();
    resetAllLevels();
    closeResetDialog(false);
    router.render();
    document.querySelector("#results-progress-settings")?.focus({ preventScroll: true });
    toast("已重置進度，可以從第 1 關重新開始。");
    return;
  }
  if (button.dataset.levelReset) {
    resetLevels(button.dataset.levelReset, "restart");
    document.querySelector(".level-start-next")?.focus();
    return;
  }
  if (button.hasAttribute("data-resume")) {
    location.hash = exercise.canShowExplanation() ? "#explanation" : "#exercise";
  } else if (button.hasAttribute("data-home")) {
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
  else if (button.dataset.chatReply)
    exercise.sendChatMessage(button.dataset.chatReply);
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
