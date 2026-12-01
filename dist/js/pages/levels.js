import { bank } from "../data/questions.js?v=nav-3";
import { LEVEL_COUNT, clearLevelEvent, getLevelProgress, gradeFor, levelState, levelThemes } from "../core/levels.js?v=nav-3";
import { pixelIcon } from "../components/pixel-art.js?v=nav-3";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function levelNode(theme, level, progress) {
  const state = levelState(theme.id, level);
  const question = bank.find((item) => item.id === theme.ids[level - 1]);
  const result = progress.results[level - 1];
  const misses = state === "cleared" ? result?.misses || 0 : progress.misses?.[level] || 0;
  const status = state === "cleared"
    ? `<span class="level-status">${pixelIcon("check", { size: 3 })}${misses ? `答錯 ${misses} 次後答對` : "一次就答對"}</span>`
    : state === "open"
      ? `<span class="level-status is-go">${pixelIcon("play", { size: 3 })}${misses ? "再試一次" : "開始這關"}</span>${misses ? `<span class="level-miss-note">已答錯 ${misses} 次，答對才能過關</span>` : ""}`
      : `<span class="level-status">${pixelIcon("lock", { size: 3 })}先過第 ${level - 1} 關</span>`;
  const label = `第 ${level} 關，${question?.title || ""}，${state === "cleared" ? "已過關" : state === "open" ? "可以開始" : "還沒解鎖"}`;
  // Cleared levels show a small "再玩一次" next to the level number: 第 1 關 ｜ 再玩一次.
  const replay = state === "cleared"
    ? `<button type="button" class="secondary level-replay" data-level-start="${theme.id}" data-level="${level}" data-replay="1" aria-label="再玩一次第 ${level} 關，不會改變錢包">${pixelIcon("play", { size: 2 })}再玩一次</button>`
    : "";
  const inner = `<span class="level-head"><span class="level-number">第 ${level} 關</span>${replay}</span><span class="level-title">${escapeHtml(question?.title || "")}</span>${status}`;
  if (state === "open")
    return `<li class="level-node is-open"><button type="button" class="level-button" data-level-start="${theme.id}" data-level="${level}" aria-label="${escapeHtml(label)}">${inner}</button></li>`;
  return `<li class="level-node is-${state}"><div class="level-button" role="group" aria-label="${escapeHtml(label)}">${inner}</div></li>`;
}

function banner(theme, progress) {
  if (progress.lastEvent === "bankrupt")
    return `<p class="level-banner is-bad" role="status">錢被騙光了！錢包已補回 NT$${theme.startMoney}，從第 1 關重新開始。</p>`;
  const replayed = /^replayed-(\d)$/.exec(progress.lastEvent || "");
  if (replayed)
    return `<p class="level-banner" role="status">第 ${replayed[1]} 關重玩完成！重玩只是練習，不會改變錢包和成績。</p>`;
  const missed = /^missed-(\d)$/.exec(progress.lastEvent || "");
  if (missed)
    return `<p class="level-banner is-bad" role="status">第 ${missed[1]} 關還沒答對。要答對才能過關，錢包還有 NT$${progress.money}。</p>`;
  const match = /^cleared-(\d)$/.exec(progress.lastEvent || "");
  if (!match) return "";
  const level = Number(match[1]);
  if (level === LEVEL_COUNT) return `<p class="level-banner" role="status">三關都完成了！看看你的成績。</p>`;
  return `<p class="level-banner" role="status">第 ${level} 關完成！錢包還有 NT$${progress.money}，可以挑戰第 ${level + 1} 關。</p>`;
}

function resultCard(theme, progress) {
  if (progress.cleared < LEVEL_COUNT) return "";
  const grade = gradeFor(progress.money, theme.startMoney);
  return `<section class="level-result grade-${grade.key}" aria-labelledby="level-result-title"><div class="level-result-badge">${pixelIcon("award", { size: 6 })}<span>${grade.label}</span></div><div class="level-result-copy"><h2 id="level-result-title">${grade.title}</h2><p class="level-result-money">最後還剩 <strong>NT$${progress.money}</strong></p><p>${grade.note}</p><button type="button" class="primary" data-level-reset="${theme.id}">再挑戰一次</button></div></section>`;
}

// Level map for one practice theme.
export function levelsPage(themeId) {
  const theme = levelThemes[themeId];
  if (!theme) return "";
  const progress = getLevelProgress(themeId);
  const best = progress.best ? `<p class="level-best">最佳成績：${gradeFor(progress.best.money, theme.startMoney).label}（NT$${progress.best.money}）</p>` : "";
  const html = `<section class="levels-page" aria-labelledby="levels-title"><div class="levels-head"><span class="levels-icon">${pixelIcon(theme.icon, { size: 6 })}</span><div class="levels-copy"><p class="levels-kicker">選擇關卡</p><h1 id="levels-title">${escapeHtml(theme.title)}</h1><p class="levels-sub">${escapeHtml(theme.subtitle)}</p></div><img class="levels-theme-illustration" src="${theme.image}" alt="${escapeHtml(theme.title)}主題插圖" /></div>${banner(theme, progress)}<div class="level-wallet" role="status">${pixelIcon("coin", { size: 4 })}<span>錢包</span><strong>NT$${progress.money}</strong><small>答錯一次扣 NT$100，三關共用</small></div><ol class="level-map">${Array.from({ length: LEVEL_COUNT }, (_, index) => levelNode(theme, index + 1, progress)).join("")}</ol>${resultCard(theme, progress)}${best}</section>`;
  clearLevelEvent(themeId);
  return html;
}
