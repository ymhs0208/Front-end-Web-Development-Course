import { animateWalletDebit } from "../components/wallet-reminder.js?v=clear-verdict";
import { playSceneMotion } from "./game-motion.js?v=clear-verdict";

const modalSelector = '[role="dialog"][aria-modal="true"]';
const tabbableSelector = 'a[href], button, input, select, textarea, summary, [tabindex]';
const dismissSelector = [
  '[data-wallet-dismiss]',
  '[data-skip-reward]:not([hidden])',
  '[data-close-reward]:not([hidden])',
  '[data-leave-stay]',
  '[data-reset-cancel]',
  '[data-wrong-answer-dismiss]',
  '[data-bankrupt-dismiss]',
  '[data-scene-action="dismiss-correct-modal"]',
  '[data-scene-action="close-job-menu"]',
  '[data-scene-action="decline-call"]',
  '[data-scene-action="hangup-call"]',
].join(', ');

function tabStops(modal) {
  return [...modal.querySelectorAll(tabbableSelector)].filter((element) =>
    element.tabIndex >= 0 && !element.matches(':disabled') &&
    !element.closest('[inert]') && element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility === 'visible',
  );
}

export function initModalAccessibility() {
  let activeModal = null;
  const background = new Set();

  function sync() {
    const modal = [...document.querySelectorAll(modalSelector)]
      .findLast((element) => element.getClientRects().length > 0) || null;
    if (activeModal !== modal) {
      for (const element of background) element.inert = false;
      background.clear();
      activeModal = modal;
      if (modal) {
        playSceneMotion(modal, "dialog");
        animateWalletDebit(modal);
      }
    }
    if (!modal) return;

    // Keep the modal in place for the exercise renderer, and isolate each surrounding branch.
    for (let branch = modal; branch !== document.body; branch = branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling === branch || !(sibling instanceof HTMLElement) || sibling.inert) continue;
        sibling.inert = true;
        background.add(sibling);
      }
    }
    if (!modal.contains(document.activeElement)) tabStops(modal)[0]?.focus();
  }

  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('keydown', (event) => {
    if (!activeModal || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      const dismiss = activeModal.querySelector(dismissSelector);
      if (dismiss) {
        event.preventDefault();
        dismiss.click();
      }
    }
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const stops = tabStops(activeModal);
    if (!stops.length) return;
    const index = stops.indexOf(document.activeElement);
    if (index === -1) {
      stops[event.shiftKey ? stops.length - 1 : 0].focus();
      return;
    }
    const step = event.shiftKey ? -1 : 1;
    stops[(index + step + stops.length) % stops.length].focus();
  });
  return sync;
}
