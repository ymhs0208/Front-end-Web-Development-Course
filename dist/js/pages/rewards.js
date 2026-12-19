import { STARTING_MONEY, WRONG_ANSWER_PENALTY, formatMoney } from "../core/money.js?v=welcome-wallet";
import { dueReviewIds } from "../core/review-schedule.js?v=20261212";
import { activeRandomQuestionIds, bank } from "../data/questions.js?v=20261212";
import { getPendingBadgeUnlocks, getState } from "../core/store.js?v=nav-3";
import { getRewards } from "../core/rewards.js?v=20261212";
import { LEVEL_COUNT, getLevelProgress, getWalletBalance, gradeFor, levelThemes } from "../core/levels.js?v=20261219-wallet";
import { badgeIcon, rewardBadges } from "../components/badges.js?v=clear-rewards";
import { pixelIcon } from "../components/pixel-art.js?v=20261212";
import { renderRewardClaim } from "../features/reward-claim.js?v=20261213-rewards";

function levelSteps(cleared) {
  return `<ol class="score-steps" role="list" aria-label="各關狀態">${Array.from({ length: LEVEL_COUNT }, (_, index) => {
    const level = index + 1;
    const [state, label, icon] = level <= cleared ? ["cleared", "已過關", "check"]
      : level === cleared + 1 ? ["open", "可挑戰", "flag"] : ["locked", "未解鎖", "lock"];
    return `<li class="score-step is-${state}">
      <span class="score-step-token" aria-hidden="true">${pixelIcon(icon)}</span>
      <strong>第 ${level} 關</strong><span>${label}</span>
    </li>`;
  }).join("")}</ol>`;
}

function themeAction(theme, progress) {
  const nextLevel = progress.cleared + 1;
  if (nextLevel > LEVEL_COUNT) {
    return `<a class="score-go" href="#levels-${theme.id}" aria-label="查看關卡與重玩：${theme.title}">查看關卡與重玩 <span aria-hidden="true">›</span></a>`;
  }
  const action = progress.misses[nextLevel] ? "再試" : progress.cleared ? "繼續" : "開始";
  const label = `${action}第 ${nextLevel} 關`;
  return `<button class="score-go" type="button" data-level-start="${theme.id}" data-level="${nextLevel}" aria-label="${label}：${theme.title}">${label} <span aria-hidden="true">›</span></button>`;
}

function themeCard(theme, progress) {
  const grade = progress.cleared === LEVEL_COUNT ? gradeFor(progress.gradeMoney ?? theme.startMoney, theme.startMoney) : null;
  const best = progress.best ? gradeFor(progress.best.money, theme.startMoney) : null;
  return `<li class="score-card score-theme-${theme.id}">
    <div class="score-heading"><span class="score-icon" aria-hidden="true">${pixelIcon(theme.icon)}</span><h3>${theme.title}</h3></div>
    <div class="score-body">
      <p class="score-progress">已通過 <strong>${progress.cleared} / ${LEVEL_COUNT}</strong> 關</p>
      ${levelSteps(progress.cleared)}
      ${grade ? `<p class="score-grade">${pixelIcon("award")} <span>本次等第 <strong>${grade.label}</strong></span></p>` : ""}
      ${best ? `<p class="score-best">最佳紀錄 <strong>${best.label}</strong></p>` : ""}
      ${themeAction(theme, progress)}
    </div>
  </li>`;
}

export function rewardsPage() {
  const { attempts } = getState();
  const reward = getRewards(attempts, bank);
  const due = dueReviewIds(activeRandomQuestionIds, attempts).length;
  const practiced = new Set(attempts.filter(a => activeRandomQuestionIds.includes(a.id)).map(a => a.id)).size;
  const themes = Object.values(levelThemes).map((theme) => ({ theme, progress: getLevelProgress(theme.id) }));
  const cleared = themes.reduce((total, { progress }) => total + progress.cleared, 0);
  const total = themes.length * LEVEL_COUNT;
  const finished = cleared === total;
  return `<section class="results-dashboard game-results" aria-labelledby="results-title">
    <div class="results-summary${finished ? " all-cleared" : ""}">
      <div class="results-title">
        <h1 id="results-title">我的成績</h1>
        ${finished
          ? `<p class="results-victory">${pixelIcon("award", {size: 3})}九關全過！</p>`
          : `<p class="results-practiced">${practiced ? `已練習 ${practiced} / ${activeRandomQuestionIds.length} 題，包含闖關和三題練習。` : "選一個主題，開始你的第一關。"}</p>`}
      </div>
      <div class="results-mascot" aria-hidden="true">
        <span class="results-sparkle"></span>
        <img src="assets/home-mascot-bear.webp" width="384" height="384" alt="">
        <span class="results-sparkle"></span>
      </div>
      <div class="results-hud">
        <div class="results-meter">
          <p>${pixelIcon("flag")} 主題闖關已通過 <strong>${cleared} / ${total}</strong> 關</p>
          <div class="results-progress-track" aria-hidden="true">${Array.from({ length: total }, (_, index) =>
            `<span class="${index < cleared ? "is-filled" : ""}"></span>`).join("")}</div>
        </div>
        <div class="results-balance">
          ${pixelIcon("coin")}
          <p class="results-wallet">我的錢包 <strong data-shared-wallet>${formatMoney(getWalletBalance())}</strong></p>
        </div>
      </div>
    </div>
    ${finished ? `<ul class="results-takeaways" aria-label="記住這三招">
      <li>${pixelIcon("line")}陌生連結不要點</li>
      <li>${pixelIcon("phone")}有人借錢，掛斷再查證</li>
      <li>${pixelIcon("shop")}購物自己開官方 App</li>
    </ul>` : ""}
    <div class="results-quick-actions" role="group" aria-label="成績捷徑">
      <button type="button" class="score-go" data-show-badges>${pixelIcon("award")}<span>查看勳章 <small>${reward.earned} / ${reward.badges.length} 枚</small></span><span aria-hidden="true">↓</span></button>
      <a class="score-go" href="#mistakes">${pixelIcon("flag")}<span>今日複習 ${practiced ? `<small>${due ? `待複習 ${due} 題` : "已完成"}</small>` : ""}</span><span aria-hidden="true">›</span></a>
    </div>
    <section class="results-missions" aria-labelledby="results-missions-title">
      <h2 id="results-missions-title">闖關進度</h2>
      <ul class="score-list" role="list">${themes.map(({ theme, progress }) => themeCard(theme, progress)).join("")}</ul>
    </section>
    <section class="results-badges" aria-labelledby="results-badges-title">
      <div class="results-badges-heading">
        <h2 id="results-badges-title" tabindex="-1">${badgeIcon("medal")} 我的勳章</h2>
        <p>已獲得 <strong>${reward.earned} / ${reward.badges.length}</strong> 枚</p>
      </div>
      ${rewardBadges(reward.badges)}
    </section>
    <details class="reward-rules results-rules">
      <summary>成績與勳章怎麼算？</summary>
      <ul><li><strong>過關規則</strong><span>答對才過關。答錯扣 ${formatMoney(WRONG_ANSWER_PENALTY)}，可以重試。</span></li>
      <li><strong>共用錢包</strong><span>所有主題和隨機練習都用同一筆錢。重玩已過關的題目不扣款。餘額用完後，錢包會補回 ${formatMoney(STARTING_MONEY)}，正在玩的主題從第 1 關重來。</span></li>
      <li><strong>錢包等第</strong><span>各主題按該主題的答錯次數計算等第。三關完成後，全對是金錢包，答錯一次是銀錢包，兩次是銅錢包，三次以上是鐵錢包。</span></li>
      ${reward.badges.map((badge) => `<li><strong>${badge.title}</strong><span>${badge.description}</span></li>`).join("")}</ul>
    </details>
    <details class="reward-rules results-rules">
      <summary id="results-progress-settings">進度設定</summary>
      <div class="reset-progress"><button type="button" class="secondary reset-progress-button" data-reset-progress>重置進度</button><p>清除闖關紀錄和勳章，共用錢包回到 ${formatMoney(STARTING_MONEY)}。字體和朗讀設定會保留。</p></div>
    </details>
  </section>${renderRewardClaim({ badges: getPendingBadgeUnlocks() })}`;
}
