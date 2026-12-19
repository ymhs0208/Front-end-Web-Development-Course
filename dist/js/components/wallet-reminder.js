import { reducedMotion } from "../features/comfort.js";
import { STARTING_MONEY, formatMoney } from "../core/money.js?v=welcome-wallet";
import { renderSuccessBadge, renderWrongMark } from "./answer-summary.js?v=20261219-wallet";

const actions = {
  correct: 'data-correct-answer-modal',
  wrong: 'data-wrong-answer-modal',
  empty: 'data-bankrupt-modal',
  shop: 'data-wrong-answer-modal',
};
const controls = {
  correct: 'data-scene-action="dismiss-correct-modal"',
  wrong: 'data-wrong-answer-dismiss',
  empty: 'data-bankrupt-dismiss',
  shop: 'data-shop-action="dismiss" data-wrong-answer-dismiss',
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function walletFill(balance) {
  return Math.min(1, Math.max(0, balance / STARTING_MONEY));
}

function renderDebitMeter(before, balance) {
  return `<div class="wallet-debit-meter" data-wallet-before="${before}" data-wallet-balance="${balance}"
    style="--wallet-fill:${walletFill(balance)};--wallet-origin:${walletFill(before)}" aria-hidden="true">
    <span class="wallet-debit-fill"></span>
  </div>`;
}

export function renderWalletReminder({
  type,
  title,
  loss,
  balance,
  illustration,
  reason,
  returnLabel,
  restartTheme = false,
}) {
  const id = `wallet-${type}`;
  const safe = type === "correct";
  const hasDebit = !safe && Number.isInteger(loss) && loss > 0 && Number.isInteger(balance);
  const depleted = type === "empty" || (type === "shop" && hasDebit && balance === 0);
  const note = depleted
    ? `我的錢包會補回 ${formatMoney(STARTING_MONEY)}。${restartTheme ? "這個主題從第 1 關再試。" : "休息一下，隨時能再練。"}`
    : safe || loss === 0 ? "這次沒有扣款。" : "這是防詐演練，扣的是我的錢包裡的假錢。";
  const remaining = Number.isInteger(balance) ? formatMoney(balance) : "";
  const buttonLabel = depleted && restartTheme ? "返回關卡地圖" : returnLabel || "知道了，查看解析";
  const image = illustration ? `<picture class="wallet-reminder-illustration">
    ${illustration.staticSrc ? `<source media="(prefers-reduced-motion: reduce)" srcset="${escapeHtml(illustration.staticSrc)}" />` : ""}
    <img src="${escapeHtml(reducedMotion() && illustration.staticSrc ? illustration.staticSrc : illustration.src)}" alt="${escapeHtml(illustration.alt)}" />
  </picture>` : "";
  return `<div class="bankrupt-overlay wallet-reminder-overlay" ${actions[type]} role="dialog" aria-modal="true" aria-labelledby="${id}-title" aria-describedby="${id}-figures ${id}-note">
    <section class="wallet-reminder-card ${safe ? "is-safe" : "is-loss"}">
      ${safe
        ? `<h2 class="answer-success-banner wallet-success-title" id="${id}-title">${renderSuccessBadge()}<span>${escapeHtml(title)}</span></h2>`
        : `<div class="wallet-reminder-heading answer-wrong-banner">
            ${renderWrongMark()}
            <div><p>錢包提醒</p><h2 id="${id}-title">${escapeHtml(title)}</h2></div>
          </div>`}
      <dl class="wallet-reminder-figures" id="${id}-figures">
        ${!safe && Number.isInteger(loss) ? `<div class="wallet-reminder-debit"><dt>本次扣款</dt><dd>${loss > 0 ? "−" : ""}${formatMoney(loss)}</dd></div>` : ""}
        ${remaining ? `<div><dt>我的錢包</dt><dd>${remaining}</dd></div>` : ""}
      </dl>
      ${hasDebit ? renderDebitMeter(balance + loss, balance) : ""}
      <div class="wallet-reminder-support">
        ${image}
        <div>
          <p class="wallet-reminder-note" id="${id}-note">${note}</p>
          ${reason ? `<div class="wallet-reminder-reason"><strong>為什麼不行</strong><p>${escapeHtml(reason)}</p></div>` : ""}
        </div>
      </div>
      <button class="primary wallet-reminder-next" type="button" ${controls[type]}>${escapeHtml(buttonLabel)}</button>
    </section>
  </div>`;
}
