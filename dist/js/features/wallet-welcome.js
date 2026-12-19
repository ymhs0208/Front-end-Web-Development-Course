import { pixelIcon } from "../components/pixel-art.js?v=20261212";
import { WRONG_ANSWER_PENALTY, formatMoney } from "../core/money.js?v=welcome-wallet";
import { getLevelProgress, getWalletBalance, LEVEL_COUNT, levelThemes } from "../core/levels.js?v=20261219-wallet";

// The wallet already has a balance on first visit. Show it alongside the campaign.
export function homeWallet() {
  const themes = Object.keys(levelThemes);
  const passed = themes.reduce((sum, id) => sum + getLevelProgress(id).cleared, 0);
  const total = themes.length * LEVEL_COUNT;
  return `<div class="home-wallet">
    <div class="wallet-cash">${pixelIcon("coin", { size: 3 })}我的錢包 <strong data-shared-wallet>${formatMoney(getWalletBalance())}</strong></div>
    <span class="wallet-rule">答錯扣 ${formatMoney(WRONG_ANSWER_PENALTY)}</span>
    <div class="campaign">${pixelIcon("flag", { size: 3 })}主題闖關 <strong>${passed} / ${total}</strong>
      <span class="campaign-track" aria-hidden="true">${Array.from({length: total}, (_, i) => i < passed ? '<i class="passed"></i>' : '<i></i>').join("")}</span>
    </div>
  </div>`;
}
