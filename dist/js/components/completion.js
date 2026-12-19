import { formatMoney } from "../core/money.js?v=welcome-wallet";
import { themeForQuestion } from "../core/levels.js?v=20261219-wallet";
import { escapeHtml } from "../core/dom.js?v=20261212";
import { pixelIcon } from "./pixel-art.js?v=20261212";
import { vaultArt } from "./vault.js";

function completionTitle(session) {
  return session.reviewPractice ? "本輪複習完成！" : "練習完成！";
}

function scoreLine(session) {
  return `共 ${session.qs.length} 題，答對 ${session.score} 題。`;
}

export function completionMessage(session) {
  return completionTitle(session) + scoreLine(session);
}

export function completionCard(session, { shop = false, dueCount = null } = {}) {
  const rows = session.qs.map((question, index) => {
    const theme = themeForQuestion(question.id);
    const result = session.outcomes[index];
    const state = result === true ? "答對" : result === false ? "待複習" : "已練習";
    const reminder = result === false
      ? `<p>安全的做法・${escapeHtml(question.options[question.answer])}</p>`
      : "";
    return `<li class="${result === true ? "secured" : "practiced"}">
      ${pixelIcon(theme?.icon || "flag", { size: 3 })}
      <span>${escapeHtml(question.title)}</span><strong>${state}</strong>${reminder}
    </li>`;
  }).join("");
  const perfect = session.score === session.qs.length;
  const mode = dueCount || !perfect ? "review" : "random";
  const label = shop ? "假購物網站找碴"
    : dueCount ? `先複習 ${Math.min(3, dueCount)} 題`
    : perfect ? "三種詐騙各抽一題" : "優先複習答錯的題目";
  const reviewNote = !shop && session.randomPractice && dueCount !== null
    ? dueCount ? `今天還有 ${dueCount} 題待複習，可以休息後再練。` : "今天的複習都完成了！"
    : "";
  return `<div class="quiz-content center result-page completion-card round-result${shop ? " shop-complete" : ""}">
    <div class="round-scene${perfect ? " is-perfect" : ""}">
      <h1 tabindex="-1">${completionTitle(session)}<span>${scoreLine(session)}</span></h1>
      <div class="round-art" aria-hidden="true">
        <img width="384" height="384" src="assets/home-mascot-bear.webp" alt="">
        ${vaultArt()}
      </div>
    </div>
    <p>我的錢包 <strong data-shared-wallet>${formatMoney(session.money)}</strong></p>
    <button class="secondary round-read" type="button" data-read data-idle-label="唸本輪結果"${shop ? ' data-shop-action="read"' : ""}>唸本輪結果</button>
    <ul class="round-list" aria-label="本輪作答">${rows}</ul>
    ${reviewNote ? `<p class="round-review-note">${pixelIcon(dueCount ? "flag" : "check", {size: 2})}<span>${reviewNote}</span></p>` : ""}
    <div class="answer-actions">
      <button class="primary" type="button" ${shop ? 'data-shop-action="restart"' : `data-start="${mode}"`}>再練三題<span>${label}</span></button>
      <button class="secondary" type="button" ${shop ? 'data-shop-action="finish"' : 'data-finish="rewards"'}>看我的成績</button>
    </div>
  </div>`;
}
