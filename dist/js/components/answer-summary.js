import { escapeHtml } from "../core/dom.js?v=20261212";
import { LEVEL_COUNT, themeForQuestion } from "../core/levels.js?v=20261219-wallet";
import { pixelIcon } from "./pixel-art.js?v=20261212";
import { vaultArt } from "./vault.js";

export function renderSuccessBadge() {
  return `<span class="answer-success-badge" aria-hidden="true">${pixelIcon("check", { size: 3 })}</span>`;
}

export function renderWrongMark() {
  return '<span class="answer-verdict-mark" aria-hidden="true">×</span>';
}

export function renderWrongVerdict() {
  return `<h1 class="answer-summary-verdict answer-wrong-banner is-wrong" tabindex="-1">${renderWrongMark()}<span>答錯了，再想一想</span></h1>`;
}

function renderStageStamp({ level, replay } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) return "";
  const caption = replay ? '<span class="answer-stage-replay">重玩完成</span>' : `<span class="answer-stage-pips" aria-hidden="true">${Array.from({ length: LEVEL_COUNT }, (_, i) =>
    `<span class="${i + 1 === level ? "is-current" : i < level ? "is-passed" : ""}"></span>`).join("")}</span>`;
  return `<div class="answer-stage-stamp"><span>第 ${level} 關</span>${caption}</div>`;
}

const exerciseReadButton = '<button class="secondary answer-summary-read" type="button" data-read data-idle-label="唸解說給我聽">唸解說給我聽</button>';

export function renderAnswerArt(theme, correct) {
  const partner = theme === "call" ? "shiba" : theme === "shop" ? "bear" : "cat";
  return `<span class="answer-scene-art" aria-hidden="true">
    <img class="answer-partner" src="assets/home-mascot-${partner}.webp" alt="" width="384" height="384">
    ${correct ? vaultArt() : pixelIcon("magnifier", { size: 4 })}
  </span>`;
}

function answerScene(session, correct) {
  const id = session?.qs?.[session.index]?.id ?? session?.ids?.[session.index];
  const theme = themeForQuestion(id)?.id ?? session?.levelTheme;
  const praise = theme === "call" ? "你先查證了對方的身分！"
    : theme === "shop" ? "你看出了購物陷阱！"
    : id === "line-scam-1" ? "你避開了假投票連結！"
    : id === "line-scam-5" ? "你識破了假客服！"
    : id === "line-scam-9" ? "你識破了假工作！" : "你守住了我的錢包！";
  const heading = correct
    ? `<h1 class="answer-summary-verdict is-correct" tabindex="-1">${renderSuccessBadge()}<span>答對了</span></h1>`
    : renderWrongVerdict();
  return `<div class="answer-scene ${correct ? "answer-success-banner" : "answer-try-again"}">
    <div class="answer-scene-copy">${heading}${correct ? `<p class="answer-praise">${praise}</p>` : ""}</div>
    ${renderAnswerArt(theme, correct)}
    ${correct ? renderStageStamp(session) : ""}
  </div>`;
}

export function renderAnswerSummary({ correct, reason, safety, safetyLabel = "安全的做法", next, session, readButton = exerciseReadButton }) {
  return `<div class="answer-summary${correct ? " is-success" : ""}">
    ${answerScene(session, correct)}
    ${!correct && reason ? `<section class="answer-summary-reason"><h2>${pixelIcon("magnifier", { size: 2 })}為什麼錯</h2><p>${escapeHtml(reason)}</p></section>` : ""}
    <section class="answer-summary-safety">
      <h2>${pixelIcon("flag", { size: 2 })}${escapeHtml(safetyLabel)}</h2>
      <p>${escapeHtml(safety)}</p>
    </section>
    <div class="answer-summary-actions" role="group" aria-label="解析操作">
      ${next}
      ${readButton}
    </div>
  </div>`;
}

export function renderAnswerHeader({ topic, session, number, total }) {
  const questionNumber = number ?? session.index + 1;
  const questionCount = total ?? (session.qs || session.ids).length;
  const step = session.level
    ? `第 ${session.level} 關`
    : questionCount === 1 ? `第 ${questionNumber} 題` : `第 ${questionNumber} / ${questionCount} 題`;
  return `<div class="quiz-top"><span>${escapeHtml(topic)}</span><span>${step}</span></div>`;
}

export function renderSuccessResult({ topic, session, number, total, details, pageClass = "", ...summary }) {
  return `${renderAnswerHeader({ topic, session, number, total })}
    <article class="quiz-content answer-page answer-success-page ${pageClass}">
      ${renderAnswerSummary({ ...summary, correct: true, session })}
      ${details}
    </article>`;
}

// The full poster lives in the expandable explanation.
export const ANTI_SCAM_POSTER = {
  src: "assets/poster-165.jpg",
  alt: "防詐騙簡單記海報：陌生人傳投票連結，不要點；手機簡訊驗證碼，千萬別給；遇到可疑，先打 165 反詐騙專線詢問",
};
const posterFigure = `<figure class="answer-poster"><img src="${ANTI_SCAM_POSTER.src}" width="720" height="960" alt="${ANTI_SCAM_POSTER.alt}" loading="lazy" decoding="async">
  <figcaption><button type="button" data-zoom-poster>${pixelIcon("magnifier", {size: 2})}放大看海報</button></figcaption>
</figure>`;
export function renderAnswerDetails(content, label = "看詳細解析（為什麼要小心？）", { open = false, poster = label === "看詳細解析（為什麼要小心？）" } = {}) {
  return `<details class="answer-details"${open ? " open" : ""}><summary>${escapeHtml(label)}</summary>
    <div class="answer-details-body"><div class="answer-details-copy">${content}</div>${poster ? posterFigure : ""}</div>
    <button type="button" class="answer-fold" data-close-explanation>收起解析，回到結果 <span aria-hidden="true">↑</span></button>
  </details>`;
}

export function answerSummarySpeech(page) {
  const summary = page?.querySelector?.(".answer-summary");
  if (!summary) return "";
  const verdict = summary.querySelector("h1");
  const reason = summary.querySelector(".answer-summary-reason");
  const safety = summary.querySelector(".answer-summary-safety");
  const details = summary.parentElement.querySelectorAll(".answer-details[open] > .answer-details-body");
  return [
    verdict.textContent.replace(/^[✓×]\s*/, ""),
    summary.querySelector(".answer-praise")?.textContent,
    ...(reason ? [reason.querySelector("h2").textContent, reason.querySelector("p").textContent] : []),
    safety.querySelector("h2").textContent,
    safety.querySelector("p").textContent,
    ...Array.from(details, (body) => [
      body.querySelector(".answer-details-copy").innerText.trim(),
      body.querySelector(".answer-poster img")?.alt,
    ]).flat(),
  ].filter(Boolean).join("。").replace(/([！？。])。/g, "$1");
}
