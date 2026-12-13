import { activeCallQuestionIds, activeLineQuestionIds, activeRandomQuestionIds, bank } from "../data/questions.js?v=20261212";
import { getState } from "../core/store.js?v=nav-3";
import { describeDue, nextReviewAt, reviewQueue } from "../core/review-schedule.js?v=20261212";
import { escapeHtml } from "../features/line-chat.js?v=20261212c";

function topicName(id) {
  if (activeLineQuestionIds.includes(id)) return "LINE 詐騙情境";
  if (activeCallQuestionIds.includes(id)) return "熟人來電借錢";
  return "假購物網站找碴";
}

function statusText(item, now) {
  if (item.due) return item.lastCorrect ? "隔了一段時間，再練一次" : "上次答錯，今天再練";
  return `${describeDue(item.dueAt, now)}再複習`;
}

function reviewCard(item, now) {
  const question = bank.find((entry) => entry.id === item.id);
  if (!question) return "";
  const safe = question.options?.[question.answer] || "";
  return `<li class="mistake-card review-card${item.due ? " is-due" : ""}">
    <p class="review-card-topic">${escapeHtml(topicName(item.id))}</p>
    <h2>${escapeHtml(question.title)}</h2>
    <p class="review-card-status"><strong>${escapeHtml(statusText(item, now))}</strong>${item.wrongCount ? ` · 答錯過 ${item.wrongCount} 次` : ""}</p>
    ${item.due || item.isNew ? "" : `<p class="review-card-safe"><strong>安全的做法：</strong>${escapeHtml(safe)}</p>`}
  </li>`;
}

// 今日複習: spaced review over every open question (see core/review-schedule.js).
export function mistakePage(now = Date.now()) {
  const attempts = getState().attempts;
  const queue = reviewQueue(activeRandomQuestionIds, attempts, now);
  const due = queue.filter((item) => item.due);
  const practiced = queue.filter((item) => !item.isNew);
  const next = nextReviewAt(activeRandomQuestionIds, attempts, now);
  const summary = due.length
    ? `今天有 <span class="review-count">${due.length}</span> 題要複習。答錯的題目會先出現。`
    : practiced.length
      ? `今天的複習都完成了。${next ? `下次複習：<span class="review-count">${describeDue(next, now)}</span>。` : ""}`
      : "還沒有練習紀錄。先去闖關，答過的題目會照時間排進複習。";
  return `<section class="results-dashboard mistakes-page review-page" aria-labelledby="mistakes-title">
    <div class="results-summary">
      <h1 id="mistakes-title">今日複習</h1>
      <p class="mistake-count">${summary}</p>
      ${due.length
        ? `<button class="score-go results-review" type="button" data-start="review">開始複習 ${Math.min(3, due.length)} 題 <span aria-hidden="true">›</span></button>`
        : practiced.length
          ? '<button class="score-go results-review" type="button" data-start="review">想多練習，也可以現在複習 <span aria-hidden="true">›</span></button>'
          : '<a class="score-go" href="#practice">去選練習主題 <span aria-hidden="true">›</span></a>'}
    </div>
    ${practiced.length ? `<ul class="mistake-list" role="list">${practiced.map((item) => reviewCard(item, now)).join("")}</ul>
    ${queue.length > practiced.length ? `<p class="review-unseen">還有 ${queue.length - practiced.length} 題沒練過，會在沒有該複習的題目時補上。</p>` : ""}` : ""}
    <details class="reward-rules results-rules review-rules">
      <summary>複習怎麼排？</summary>
      <ul>
        <li><strong>答錯</strong><span>當天就會再出現。</span></li>
        <li><strong>答對</strong><span>隔 1 天、3 天、7 天、14 天、30 天再考一次，越熟隔越久。</span></li>
        <li><strong>又答錯</strong><span>回到第一步，當天再練一次。</span></li>
        <li><strong>紀錄</strong><span>只存在這台裝置的瀏覽器，不會上傳。</span></li>
      </ul>
    </details>
  </section>`;
}

// Short label for the home page and score page shortcuts.
export function reviewShortcut(now = Date.now()) {
  const attempts = getState().attempts;
  const queue = reviewQueue(activeRandomQuestionIds, attempts, now);
  if (!queue.some((item) => !item.isNew)) return null;
  const dueCount = queue.filter((item) => item.due).length;
  const next = nextReviewAt(activeRandomQuestionIds, attempts, now);
  return {
    dueCount,
    label: dueCount ? `今日複習 ${dueCount} 題` : "今日複習完成",
    detail: dueCount ? "答錯和太久沒練的題目" : next ? `下次：${describeDue(next, now)}` : "",
  };
}
