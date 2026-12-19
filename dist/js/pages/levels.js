import { WRONG_ANSWER_PENALTY, formatMoney } from "../core/money.js?v=welcome-wallet";
import { bank } from "../data/questions.js?v=20261212";
import { LEVEL_COUNT, clearLevelEvent, getLevelProgress, gradeFor, levelState, levelThemes } from "../core/levels.js?v=20261219-wallet";
import { pixelIcon } from "../components/pixel-art.js?v=20261212";
import { getPendingBadgeUnlocks } from "../core/store.js?v=nav-3";
import { renderRewardClaim } from "../features/reward-claim.js?v=20261213-rewards";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function levelNode(theme, level, progress) {
  const state = levelState(theme.id, level);
  const question = bank.find((item) => item.id === theme.ids[level - 1]);
  const result = progress.results[level - 1];
  const misses = state === "cleared" ? result?.misses || 0 : progress.misses?.[level] || 0;
  const status = state === "cleared" ? "已過關" : state === "open" ? "目前關卡" : "未解鎖";
  const icon = state === "cleared" ? "check" : state === "locked" ? "lock" : null;
  const note = state === "cleared"
    ? misses ? `答錯 ${misses} 次後答對` : "一次就答對"
    : state === "open" && misses ? `已答錯 ${misses} 次，答對才能過關` : "";
  const checkpoint = `<span class="level-number" id="checkpoint-${level}"><span class="level-number-word">第</span> <strong>${level}</strong> <span class="level-number-word">關</span></span>`;
  const content = `<span class="level-card-copy">
      <span class="level-status">${icon ? pixelIcon(icon, { size: 2 }) : ""}${status}</span>
      <span class="level-title" id="level-title-${level}">${escapeHtml(question?.title || "")}</span>
      ${note ? `<span class="level-card-note">${note}</span>` : ""}
    </span>`;
  const start = `data-level-start="${theme.id}" data-level="${level}"`;
  if (state === "open") {
    const unlocked = progress.lastEvent === `cleared-${level - 1}` ||
      (level === 1 && progress.lastEvent === "restart");
    return `<li class="level-node is-open" aria-current="step"${unlocked ? " data-just-unlocked" : ""}>${checkpoint}
      <button type="button" class="level-card" ${start}>${content}
        <span class="level-card-action">${misses ? "重試這一關" : "挑戰這一關"} <span aria-hidden="true">→</span></span>
      </button>
    </li>`;
  }
  const footer = state === "cleared"
    ? `<button type="button" class="level-card-action level-card-replay" ${start} data-replay="1" aria-label="再玩一次第 ${level} 關，不會改變錢包">再玩一次 <span aria-hidden="true">↺</span></button>`
    : `<span class="level-card-prerequisite">先過第 ${level - 1} 關</span>`;
  return `<li class="level-node is-${state}">${checkpoint}<div class="level-card">${content}${footer}</div></li>`;
}

function banner(theme, progress) {
  if (progress.lastEvent === "bankrupt")
    return `<p class="level-banner is-bad" role="status">我的錢包用完了，已補回 ${formatMoney(theme.startMoney)}，從第 1 關重新開始。</p>`;
  const replayed = /^replayed-(\d)$/.exec(progress.lastEvent || "");
  if (replayed)
    return `<p class="level-banner" role="status">第 ${replayed[1]} 關重玩完成！重玩只是練習，不會改變錢包和成績。</p>`;
  const missed = /^missed-(\d)$/.exec(progress.lastEvent || "");
  if (missed)
    return `<p class="level-banner is-bad" role="status">第 ${missed[1]} 關還沒答對。要答對才能過關，錢包還有 ${formatMoney(progress.money)}。</p>`;
  const match = /^cleared-(\d)$/.exec(progress.lastEvent || "");
  if (!match) return "";
  const level = Number(match[1]);
  if (level === LEVEL_COUNT) return "";
  return `<p class="level-banner" role="status">第 ${level} 關完成！錢包還有 ${formatMoney(progress.money)}，可以挑戰第 ${level + 1} 關。</p>`;
}

function resultCard(theme, progress) {
  if (progress.cleared < LEVEL_COUNT) return "";
  const nextTheme = Object.values(levelThemes).find((item) => getLevelProgress(item.id).cleared < LEVEL_COUNT);
  const destination = nextTheme ? `#levels-${nextTheme.id}` : "#rewards";
  const label = nextTheme ? `挑戰${nextTheme.title}` : "九關完成，看我的成績";
  const grade = gradeFor(progress.gradeMoney ?? theme.startMoney, theme.startMoney);
  return `<section class="level-result grade-${grade.key}" aria-labelledby="level-result-title">
    <div class="level-result-badge">
      <span class="unlock-medallion" aria-hidden="true">${pixelIcon("award", { size: 6 })}</span>
      <span>${grade.label}</span>
    </div>
    <div class="level-result-copy">
      <p class="level-result-progress">三關完成</p>
      <h2 id="level-result-title" tabindex="-1">${grade.title}</h2>
      <p>${grade.note}</p>
      <div class="level-result-actions">
        <a class="primary" href="${destination}">${label} <span aria-hidden="true">→</span></a>
        <button type="button" class="secondary" data-level-reset="${theme.id}">再挑戰一次 <span aria-hidden="true">↺</span></button>
      </div>
    </div>
  </section>`;
}

function recoveryComic(themeId) {
  if (themeId !== "call") return "";
  return `<details class="recovery-comic">
    <summary class="recovery-comic-summary">
      <span class="recovery-comic-mark" aria-hidden="true">165</span>
      <span class="recovery-comic-label"><strong>被騙了怎麼辦？</strong><small>點擊展開四格漫畫，看看可以怎麼處理</small></span>
      <span class="recovery-comic-toggle"><span class="recovery-comic-open">展開漫畫 <span aria-hidden="true">＋</span></span><span class="recovery-comic-close">收起漫畫 <span aria-hidden="true">－</span></span></span>
    </summary>
    <div class="recovery-comic-content">
      <img src="assets/anti-scam-recovery-comic.webp?v=20261207" width="1856" height="2320" loading="lazy" alt="四格漫畫：發現匯款有問題後先停止付款、保存對話和轉帳紀錄，撥打 165 詢問或報案，再提醒朋友不要匯款；追回款項並無保證。" />
    </div>
  </details>`;
}

// Level map for one practice theme.
export function levelsPage(themeId) {
  const theme = levelThemes[themeId];
  if (!theme) return "";
  const progress = getLevelProgress(themeId);
  const hasPrize = progress.lastEvent === `cleared-${LEVEL_COUNT}` && progress.cleared === LEVEL_COUNT;
  const claim = renderRewardClaim({
    themeId,
    grade: hasPrize ? gradeFor(progress.gradeMoney ?? theme.startMoney, theme.startMoney) : null,
    badges: getPendingBadgeUnlocks(),
  });
  const best = progress.best ? `<p class="level-best">最佳成績：${gradeFor(progress.best.money, theme.startMoney).label}</p>` : "";
  const title = escapeHtml(theme.title).replace(/^LINE (.+)$/, 'LINE <span class="levels-phrase">$1</span>');
  const topics = theme.subtitle.split("、");
  const subtitle = topics.length > 1
    ? topics.map((topic, index) => `<span class="levels-phrase">${escapeHtml(topic)}${index < topics.length - 1 ? "、" : ""}</span>`).join("<wbr>")
    : escapeHtml(theme.subtitle);
  const progressSteps = Array.from({ length: LEVEL_COUNT }, (_, index) =>
    `<span class="${index < progress.cleared ? "is-cleared" : ""}"></span>`).join("");
  const next = progress.cleared + 1;
  const nextAction = progress.misses[next] ? "重試" : "開始";
  const html = `<section class="levels-page" aria-labelledby="levels-title">
    <div class="levels-head" data-theme="${theme.id}">
      <div class="levels-copy">
        <p class="levels-kicker">${pixelIcon(theme.icon,{ size: 2 })}主題闖關</p>
        <h1 id="levels-title">${title}</h1>
        <p class="levels-sub">${subtitle}</p>
      </div>
      <img class="levels-theme-illustration" src="${theme.image}?v=comic-mascots" width="384" height="384" alt="" />
      ${next <= LEVEL_COUNT ? `<button type="button" class="primary level-start-next" data-level-start="${theme.id}" data-level="${next}" aria-describedby="level-title-${next}">${nextAction}第 ${next} 關 <span aria-hidden="true">→</span></button>` : ""}
      <div class="level-wallet" role="status">
        <div class="level-wallet-balance">${pixelIcon("coin", { size: 3 })}<span>我的錢包</span><strong data-shared-wallet>${formatMoney(progress.money)}</strong></div>
        <small>答錯扣 ${formatMoney(WRONG_ANSWER_PENALTY)}</small>
      </div>
    </div>
    ${banner(theme, progress)}
    ${resultCard(theme, progress)}
    <section class="level-board" aria-labelledby="level-board-title">
      <div class="level-board-head">
        <h2 id="level-board-title">闖關路線</h2>
        <a class="levels-other-topics" href="#practice"><span aria-hidden="true">‹</span> 選其他主題</a>
        <div class="level-board-progress">
          <span class="level-board-progress-label">已通過 ${progress.cleared} / ${LEVEL_COUNT} 關</span>
          <span class="level-board-meter" aria-hidden="true">${progressSteps}</span>
        </div>
      </div>
      <ol class="level-map" aria-label="各關卡" role="list">${Array.from({ length: LEVEL_COUNT }, (_, index) => levelNode(theme, index + 1, progress)).join("")}</ol>
    </section>
    ${best}
    ${recoveryComic(themeId)}
  </section>${claim}`;
  if (!hasPrize) clearLevelEvent(themeId);
  return html;
}
