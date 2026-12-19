import { activeRandomQuestionIds, bank } from "../data/questions.js?v=20261212";
import { themeForQuestion } from "../core/levels.js?v=20261219-wallet";
import { pixelIcon } from "../components/pixel-art.js?v=20261212";
import { getState } from "../core/store.js?v=nav-3";
import { describeDue, nextReviewAt, reviewQueue } from "../core/review-schedule.js?v=20261212";
import { escapeHtml } from "../core/dom.js?v=20261212";

function statusText(item, now) {
  if (item.due) return item.lastCorrect ? "隔了一段時間，再練一次" : "上次答錯，今天再練";
  return `${describeDue(item.dueAt, now)}再複習`;
}

function reviewCard(item, now) {
  const question = bank.find((entry) => entry.id === item.id);
  if (!question) return "";
  const theme = themeForQuestion(item.id);
  const safe = question.options?.[question.answer] || "";
  return `<li class="mistake-card review-card${item.due ? " is-due" : ""}">
    <p class="review-card-topic">${pixelIcon(theme.icon, {size: 3})}${escapeHtml(theme.title)}</p>
    <h3>${escapeHtml(question.title)}</h3>
    <p class="review-card-status">${pixelIcon(item.due ? "flag" : "check",{size: 2})}<strong>${escapeHtml(statusText(item, now))}</strong></p>
    ${item.due || item.isNew ? "" : `<p class="review-card-safe"><strong>安全的做法</strong>${escapeHtml(safe)}</p>`}
  </li>`;
}

// 今日複習: spaced review over every open question (see core/review-schedule.js).
export function mistakePage(now = Date.now(), attempts = getState().attempts) {
  const queue = reviewQueue(activeRandomQuestionIds, attempts, now);
  const due = queue.filter((item) => item.due);
  const practiced = queue.filter((item) => !item.isNew);
  const next = nextReviewAt(activeRandomQuestionIds, attempts, now);
  const summary = due.length
    ? `今天有 <span class="review-count">${due.length}</span> 題要複習。${due.some(item => !item.lastCorrect) ? "先練上次答錯的題目。" : "複習一下，看看還記不記得。"}`
    : practiced.length
      ? `今天的複習都完成了。${next ? `下次複習：<span class="review-count">${describeDue(next, now)}</span>。` : ""}`
      : "先玩三題，答過的題目就會出現在這裡。";
  const later = practiced.filter(item => !item.due);
  const group = (title, items) => items.length ? `
    <section class="review-group">
      <h2>${title} <span>${items.length} 題</span></h2>
      <ul class="mistake-list" role="list">${items.map(item => reviewCard(item, now)).join("")}</ul>
    </section>` : "";
  return `<section class="results-dashboard mistakes-page review-page" aria-labelledby="mistakes-title">
    <div class="results-summary review-overview">
      <img class="review-host" src="assets/home-mascot-cat.webp" width="384" height="384" alt="">
      <h1 id="mistakes-title">今日複習</h1>
      <p class="mistake-count">${summary}</p>
      <button class="score-go results-review" type="button" data-start="${practiced.length ? "review" : "random"}">
        <span>${due.length ? "開始複習" : practiced.length ? "再練三題" : "開始練習"}
        ${due.length ? `<small>本輪 3 題，先複習 ${Math.min(3, due.length)} 題</small>` : ""}</span><span aria-hidden="true">→</span>
      </button>
    </div>
    ${group("今天要練", due)}
    ${group("已經練過", later)}
    ${!practiced.length ? `<section class="review-group">
      <h2>怎麼複習？</h2>
      <ol class="review-intro" role="list">
        <li>${pixelIcon("play")}<strong>先玩三題</strong><p>每種詐騙各出一題。</p></li>
        <li>${pixelIcon("flag")}<strong>答錯了</strong><p>今天就能再練，先看懂安全的做法。</p></li>
        <li>${pixelIcon("check")}<strong>答對了</strong><p>隔幾天再練，記得越熟，間隔越久。</p></li>
      </ol>
    </section>` : ""}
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
