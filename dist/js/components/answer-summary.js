import { escapeHtml } from "../core/dom.js?v=20261212";
import { LEVEL_COUNT } from "../core/levels.js?v=shared-wallet";
import { pixelIcon } from "./pixel-art.js?v=20261212";

export function renderSuccessBadge() {
  return `<span class="answer-success-badge" aria-hidden="true">${pixelIcon("check", { size: 3 })}</span>`;
}

export function renderWrongMark() {
  return '<span class="answer-verdict-mark" aria-hidden="true">×</span>';
}

export function renderWrongVerdict() {
  return `<h1 class="answer-summary-verdict answer-wrong-banner is-wrong" tabindex="-1">${renderWrongMark()}<span>答錯了</span></h1>`;
}

function renderStageStamp({ level, replay } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) return "";
  const caption = replay ? '<span class="answer-stage-replay">重玩完成</span>' : `<span class="answer-stage-pips" aria-hidden="true">${Array.from({ length: LEVEL_COUNT }, (_, i) =>
    `<span class="${i + 1 === level ? "is-current" : i < level ? "is-passed" : ""}"></span>`).join("")}</span>`;
  return `<div class="answer-stage-stamp"><span>第 ${level} 關</span>${caption}</div>`;
}

const exerciseReadButton = '<button class="secondary answer-summary-read" type="button" data-read data-idle-label="唸解說給我聽">唸解說給我聽</button>';

export function renderAnswerSummary({ correct, safety, safetyLabel = "安全的做法", next, session, readButton = exerciseReadButton }) {
  const verdict = correct
    ? `<div class="answer-success-banner">
        <h1 class="answer-summary-verdict is-correct" tabindex="-1">${renderSuccessBadge()}<span>答對了</span></h1>
        ${renderStageStamp(session)}
      </div>`
    : renderWrongVerdict();
  return `<div class="answer-summary${correct ? " is-success" : ""}">
    ${verdict}
    <section class="answer-summary-safety">
      <h2>${escapeHtml(safetyLabel)}</h2>
      <p>${escapeHtml(safety)}</p>
    </section>
    <div class="answer-summary-actions" role="group" aria-label="解析操作">
      ${next}
      ${readButton}
    </div>
  </div>`;
}

export function renderSuccessResult({ topic, session, number, total, details, pageClass = "", ...summary }) {
  const questionNumber = number ?? session.index + 1;
  const questionCount = total ?? (session.qs || session.ids).length;
  const step = session.level
    ? `第 ${session.level} 關`
    : questionCount === 1 ? `第 ${questionNumber} 題` : `第 ${questionNumber} / ${questionCount} 題`;
  return `<div class="quiz-top"><span>${escapeHtml(topic)}</span><span>${step}</span></div>
    <article class="quiz-content answer-page answer-success-page ${pageClass}">
      ${renderAnswerSummary({ ...summary, correct: true, session })}
      ${details}
    </article>`;
}

// The 165 anti-scam poster closes the "why" block on every explanation page, right or wrong.
export const ANTI_SCAM_POSTER = {
  src: "assets/poster-165.jpg",
  alt: "防詐騙簡單記海報：陌生人傳投票連結，不要點；手機簡訊驗證碼，千萬別給；遇到可疑，先打 165 反詐騙專線詢問",
};
const posterFigure = `<figure class="answer-poster"><img src="${ANTI_SCAM_POSTER.src}" width="720" height="960" alt="${ANTI_SCAM_POSTER.alt}" loading="lazy" decoding="async"></figure>`;
// For the short 「為什麼錯」 pages that have no 「為什麼要小心？」 block.
export function renderAnswerPoster() {
  return posterFigure;
}

// The first block (why it is risky) opens by default: it is the lesson itself, and it carries the poster.
export function renderAnswerDetails(content, label = "為什麼要小心？", { open = label === "為什麼要小心？", poster = label === "為什麼要小心？" } = {}) {
  return `<details class="answer-details"${open ? " open" : ""}><summary>${escapeHtml(label)}</summary><div class="answer-details-body">${content}${poster ? posterFigure : ""}</div></details>`;
}

export function answerSummarySpeech(page) {
  const summary = page?.querySelector?.(".answer-summary");
  if (!summary) return "";
  const verdict = summary.querySelector("h1");
  const safety = summary.querySelector(".answer-summary-safety");
  const details = summary.parentElement.querySelectorAll(".answer-details[open] > .answer-details-body");
  return [
    verdict.textContent.replace(/^[✓×]\s*/, ""),
    safety.querySelector("h2").textContent,
    safety.querySelector("p").textContent,
    ...Array.from(details, (body) => body.innerText.trim()),
  ].join("。");
}
