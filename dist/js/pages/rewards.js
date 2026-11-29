import { bank } from "../data/questions.js?v=levels-3";
import { getState } from "../core/store.js?v=pixel-21";
import { getRewards } from "../core/rewards.js?v=levels-1";
import { LEVEL_COUNT, getLevelProgress, gradeFor, levelThemes } from "../core/levels.js?v=pixel-21";
import { rewardBadges } from "../components/badges.js?v=job-9-4";
import { pixelIcon } from "../components/pixel-art.js?v=levels-2";

function themeCard(theme) {
  const progress = getLevelProgress(theme.id);
  const done = progress.cleared >= LEVEL_COUNT;
  const grade = done ? gradeFor(progress.money, theme.startMoney) : null;
  const best = progress.best ? gradeFor(progress.best.money, theme.startMoney) : null;
  const status = done
    ? `<p class="score-grade grade-${grade.key}">${grade.label}・${grade.title}</p>`
    : `<p class="score-progress">已過 ${progress.cleared} / ${LEVEL_COUNT} 關</p>`;
  return `<li class="score-card"><span class="score-icon">${pixelIcon(theme.icon, { size: 5 })}</span><div class="score-copy"><h2>${theme.title}</h2>${status}<p class="score-money">${pixelIcon("coin", { size: 3 })}錢包 <strong>NT$${progress.money}</strong></p>${best ? `<p class="score-best">最佳：${best.label}（NT$${progress.best.money}）</p>` : ""}</div><a class="score-go" href="#levels-${theme.id}">${done ? "再挑戰" : progress.cleared ? "繼續闖關" : "開始闖關"} <span aria-hidden="true">›</span></a></li>`;
}

// My results: money kept per theme (no stars), plus the existing badges.
export function rewardsPage() {
  const reward = getRewards(getState().attempts, bank);
  return `<section class="rewards-page"><div class="ios-title"><h1>我的成績</h1><p>看看每個主題，你守住了多少錢。</p></div>
    <ul class="score-list">${Object.values(levelThemes).map(themeCard).join("")}</ul>
    <div class="section-head"><h2>我的勳章</h2><span class="reward-total">已獲得 ${reward.earned} 枚</span></div>${rewardBadges(reward.badges)}<details class="reward-rules"><summary>成績怎麼算？</summary><ul><li><strong>錢包等第</strong><span>每個主題三關共用一個錢包，答錯一次扣 NT$100。三關都沒被騙是金錢包，被騙一次是銀錢包，兩次是銅錢包。錢被騙光會從第 1 關重來。</span></li>${reward.badges.map((b) => `<li><strong>${b.title}</strong><span>${b.description}</span></li>`).join("")}</ul></details><div class="reset-progress"><button type="button" class="secondary reset-progress-button" data-reset-progress>重置進度</button><p>清除所有闖關紀錄、錢包和勳章，從頭開始。字體和朗讀設定會保留。</p></div></section>`;
}
