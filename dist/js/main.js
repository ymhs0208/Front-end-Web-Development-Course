import { toast } from "./components/notifications.js?v=job-9-4";
import { loadState } from "./core/store.js?v=levels-3";
import { createRouter } from "./core/router.js?v=pixel-4";
import { initAccessibility } from "./features/accessibility.js?v=pixel-4";
import { createExerciseController } from "./features/exercise.js?v=pixel-5";
import { initIntegration } from "./features/integration.js?v=branch-call-8";
import { exportProgress } from "./features/export.js?v=branch-call-8";
import { resetLevels } from "./core/levels.js?v=levels-2";
import { createShopController } from "./features/fake-shop.js?v=pixel-4";

loadState(toast);
let router;
const exercise = createExerciseController({ refresh: () => router.render() });
const shop = createShopController();
router = createRouter(exercise, shop);
initAccessibility();
initIntegration(exercise, shop);
router.init();

// One application event boundary; each feature owns its implementation.
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.levelStart) {
    const level = Number(button.dataset.level);
    if (button.dataset.levelStart === "shop") shop.startLevel(level);
    else exercise.startLevel(button.dataset.levelStart, level);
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
