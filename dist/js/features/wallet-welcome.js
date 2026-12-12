import { pixelIcon } from "../components/pixel-art.js?v=20261212";
import { STARTING_MONEY, WRONG_ANSWER_PENALTY, formatMoney } from "../core/money.js?v=welcome-wallet";
import { getWalletBalance } from "../core/levels.js?v=shared-wallet";

const claimKey = "vault-welcome-wallet-v1";
const storageNames = ["localStorage", "sessionStorage"];
const award = formatMoney(STARTING_MONEY);

function alreadyClaimed() {
  return storageNames.some((name) => {
    try {
      return window[name].getItem(claimKey) === "claimed";
    } catch {
      return false;
    }
  });
}

function rememberClaim() {
  for (const name of storageNames) {
    try {
      window[name].setItem(claimKey, "claimed");
      return;
    } catch {
      // When persistent storage is blocked, remember the claim for this tab if possible.
    }
  }
}

function walletArtwork() {
  return `<div class="wallet-welcome-scene" aria-hidden="true">
    <div class="wallet-welcome-coins"><span>${pixelIcon("coin", { size: 4 })}</span><span>${pixelIcon("coin", { size: 4 })}</span><span>${pixelIcon("coin", { size: 4 })}</span></div>
    <div class="wallet-welcome-purse"><span class="wallet-welcome-pocket"></span><span class="wallet-welcome-clasp">${pixelIcon("coin", { size: 3 })}</span></div>
  </div>`;
}

// One step: see the amount and the rule, press one button.
function walletCard() {
  return `<section class="wallet-welcome-card">
    <p class="wallet-welcome-kicker">新手錢包</p>
    <h2 id="wallet-welcome-title" tabindex="-1">你的練習金到了</h2>
    <p id="wallet-welcome-description">遊戲練習金，不會動到你的錢。答錯一次扣 ${formatMoney(WRONG_ANSWER_PENALTY)}。</p>
    <p class="wallet-welcome-amount">${award}</p>
    ${walletArtwork()}
    <button class="primary wallet-welcome-action" type="button" data-wallet-dismiss>收下 ${award}，開始</button>
  </section>`;
}

export function initWalletWelcome(syncModalAccessibility) {
  if (alreadyClaimed()) return;
  if (getWalletBalance() < STARTING_MONEY) {
    rememberClaim();
    return;
  }

  const returnFocus = document.activeElement;
  const dialog = document.createElement("div");
  dialog.className = "wallet-welcome";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "wallet-welcome-title");
  dialog.setAttribute("aria-describedby", "wallet-welcome-description");
  dialog.innerHTML = walletCard();
  document.body.append(dialog);
  function close() {
    window.removeEventListener("storage", syncClaim);
    dialog.remove();
    syncModalAccessibility();
    if (returnFocus?.isConnected && returnFocus !== document.body && !returnFocus.closest("[inert]"))
      returnFocus.focus({ preventScroll: true });
    else if (document.activeElement === document.body)
      document.querySelector("#main")?.focus({ preventScroll: true });
  }

  function syncClaim(event) {
    if (event.key === claimKey && event.newValue === "claimed") close();
  }

  window.addEventListener("storage", syncClaim);
  dialog.addEventListener("click", (event) => {
    if (!event.target.closest("[data-wallet-dismiss]")) return;
    rememberClaim();
    close();
  });
  syncModalAccessibility();
}
