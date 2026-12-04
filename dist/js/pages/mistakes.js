import { activeLineQuestionIds } from "../data/questions.js?v=nav-3";
import { getMistakes } from "../core/store.js?v=nav-3";
import { renderAnswerDetails } from "../components/answer-summary.js?v=clear-verdict";
import { escapeHtml } from "../features/line-chat.js?v=clear-verdict";

function mistakeCard(question) {
  return `<li class="mistake-card">
    <h2>${escapeHtml(question.title)}</h2>
    <p><strong>安全的做法</strong> ${escapeHtml(question.options[question.answer])}</p>
    <button class="secondary" type="button" data-question="${question.id}" aria-label="再練一次：${escapeHtml(question.title)}">再練一次 <span aria-hidden="true">→</span></button>
    ${renderAnswerDetails(`<p>${escapeHtml(question.trap)}</p>`)}
  </li>`;
}

export function mistakePage() {
  const list = getMistakes().filter((question) => activeLineQuestionIds.includes(question.id));
  return `<section class="results-dashboard mistakes-page" aria-labelledby="mistakes-title">
    <div class="results-summary">
      <h1 id="mistakes-title">複習 LINE 錯題</h1>
      <p class="mistake-count">${list.length ? `有 ${list.length} 題可以再練習。` : "目前沒有待複習的 LINE 錯題。"}</p>
      ${list.length ? "" : '<a class="score-go" href="#levels-line">前往 LINE 闖關 <span aria-hidden="true">›</span></a>'}
    </div>
    ${list.length ? `<ul class="mistake-list" role="list">${list.map(mistakeCard).join("")}</ul>
    <button class="score-go results-review" type="button" data-start="review">練習 LINE 題目 <span aria-hidden="true">›</span></button>` : ""}
  </section>`;
}
