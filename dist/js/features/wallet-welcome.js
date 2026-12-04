import { pixelIcon } from "../components/pixel-art.js?v=nav-3";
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

function walletCard(received) {
  return `<section class="wallet-welcome-card">
    <p class="wallet-welcome-kicker">新手錢包</p>
    <h2 id="wallet-welcome-title" tabindex="-1">${received ? `練習金已入帳！<span class="visually-hidden"> ${award}</span>` : "你的練習金到了"}</h2>
    <p id="wallet-welcome-description">遊戲練習金，不會動到你的錢。</p>
    <p class="wallet-welcome-amount" ${received ? 'data-wallet-amount aria-hidden="true"' : ""}>${award}</p>
    ${walletArtwork()}
    ${received
      ? `<button class="primary wallet-welcome-action" type="button" data-wallet-dismiss>收好錢包</button>`
      : `<button class="primary wallet-welcome-action" type="button" data-wallet-claim>領取 ${award}</button>
         <button class="wallet-welcome-skip" type="button" data-wallet-dismiss>直接領取並繼續</button>`}
    ${received ? `<p class="wallet-welcome-rule">答錯一次扣 ${formatMoney(WRONG_ANSWER_PENALTY)} 練習金。</p>` : ""}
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
  dialog.innerHTML = walletCard(false);
  document.body.append(dialog);
  let received = false;
  let animationFrame;

  function close() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    window.removeEventListener("storage", syncClaim);
    dialog.remove();
    syncModalAccessibility();
    if (returnFocus?.isConnected && returnFocus !== document.body && !returnFocus.closest("[inert]"))
      returnFocus.focus({ preventScroll: true });
    else if (document.activeElement === document.body)
      document.querySelector("#main")?.focus({ preventScroll: true });
  }

  function syncClaim(event) {
    if (!received && event.key === claimKey && event.newValue === "claimed") close();
  }

  window.addEventListener("storage", syncClaim);
  dialog.addEventListener("click", (event) => {
    if (event.target.closest("[data-wallet-dismiss]")) {
      if (!received) rememberClaim();
      close();
      return;
    }
    if (!event.target.closest("[data-wallet-claim]")) return;

    rememberClaim();
    received = true;
    dialog.classList.add("is-received");
    dialog.innerHTML = walletCard(true);
    dialog.querySelector("h2").focus();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const amount = dialog.querySelector("[data-wallet-amount]");
    amount.textContent = formatMoney(0);
    const start = performance.now();
    const countUp = (now) => {
      const progress = Math.min((now - start) / 850, 1);
      amount.textContent = formatMoney(Math.floor(STARTING_MONEY * progress));
      if (progress < 1) animationFrame = requestAnimationFrame(countUp);
    };
    animationFrame = requestAnimationFrame(countUp);
  });
  syncModalAccessibility();
}
