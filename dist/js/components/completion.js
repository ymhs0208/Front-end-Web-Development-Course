import { STARTING_MONEY, formatMoney } from "../core/money.js?v=welcome-wallet";

// End of a free practice run: show the money kept (no stars).
export function completionCard(session = {}) {
  const money = Number.isInteger(session.money) ? session.money : STARTING_MONEY;
  return `<div class="quiz-content center result-page completion-card"><span class="pixel-coin-badge" aria-hidden="true"></span><h1>你完成了，真棒！</h1><p>錢包還有 <strong data-shared-wallet>${formatMoney(money)}</strong></p><div class="answer-actions"><button class="primary" data-finish="rewards">看我的成績 <span aria-hidden="true">→</span></button></div></div>`;
}
