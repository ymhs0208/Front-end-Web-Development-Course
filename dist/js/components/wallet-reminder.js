import { STARTING_MONEY, formatMoney } from "../core/money.js?v=welcome-wallet";
import { pixelIcon } from "./pixel-art.js?v=20261212";
import { renderSuccessBadge, renderWrongMark } from "./answer-summary.js?v=20261212";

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
    <span class="wallet-debit-track"><span class="wallet-debit-trail"></span><span class="wallet-debit-fill"></span></span>
    <span class="wallet-debit-coins">${Array.from({ length: 3 }, () => pixelIcon("coin", { size: 2 })).join("")}</span>
  </div>`;
}

export function animateWalletDebit(modal) {
  const meter = modal.querySelector("[data-wallet-before]");
  const display = modal.querySelector("[data-wallet-balance-display]");
  if (!meter || !display?.firstChild) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) return;

  const before = Number(meter.dataset.walletBefore);
  const balance = Number(meter.dataset.walletBalance);
  const card = meter.closest(".wallet-reminder-card");
  const text = display.firstChild;
  const duration = 700;
  const start = performance.now();

  function show(remaining) {
    text.nodeValue = formatMoney(remaining);
    meter.style.setProperty("--wallet-fill", String(walletFill(remaining)));
  }

  function frame(now) {
    if (!modal.isConnected) return;
    const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
    const eased = 1 - (1 - progress) ** 2;
    show(Math.round(before + (balance - before) * eased));
    if (progress < 1) requestAnimationFrame(frame);
    else card.classList.remove("is-counting-debit");
  }

  show(before);
  card.classList.add("is-counting-debit");
  requestAnimationFrame(frame);
}

export function renderWalletReminder({
  type,
  title,
  loss,
  balance,
  illustration,
  reason,
  returnLabel,
}) {
  const id = `wallet-${type}`;
  const safe = type === "correct";
  const hasDebit = !safe && Number.isInteger(loss) && loss > 0 && Number.isInteger(balance);
  const remaining = Number.isInteger(balance) ? formatMoney(balance) : "";
  const balanceMarkup = hasDebit
    ? `<span class="visually-hidden">${remaining}</span><span data-wallet-balance-display aria-hidden="true">${remaining}</span>`
    : remaining;
  const buttonLabel = returnLabel || "知道了，查看解析";
  const image = illustration ? `<picture class="wallet-reminder-illustration${illustration.poster ? " is-poster" : ""}">
    ${illustration.staticSrc ? `<source media="(prefers-reduced-motion: reduce)" srcset="${escapeHtml(illustration.staticSrc)}" />` : ""}
    <img src="${escapeHtml(illustration.src)}" alt="${escapeHtml(illustration.alt)}" />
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
        ${remaining ? `<div><dt>剩餘練習金</dt><dd>${balanceMarkup}</dd></div>` : ""}
      </dl>
      ${hasDebit ? renderDebitMeter(balance + loss, balance) : ""}
      <p class="wallet-reminder-note" id="${id}-note">${safe || loss === 0 ? "這次沒有扣款。" : "這是防詐演練，扣的是練習金。"}</p>
      ${reason ? `<div class="wallet-reminder-reason"><strong>為什麼不行</strong><p>${escapeHtml(reason)}</p></div>` : ""}
      ${image}
      <button class="primary wallet-reminder-next" type="button" ${controls[type]}>${escapeHtml(buttonLabel)}</button>
    </section>
  </div>`;
}
