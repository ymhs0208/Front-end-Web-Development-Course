import { formatMoney } from "../core/money.js?v=welcome-wallet";
import { getLevelProgress, getWalletBalance, LEVEL_COUNT, levelThemes } from "../core/levels.js?v=20261219-wallet";
import { tile, tileIcon } from "../components/tiles.js?v=20261212";

function mission(id, mascot, note) {
  const theme = levelThemes[id];
  const { cleared } = getLevelProgress(id);
  const steps = Array.from({ length: LEVEL_COUNT }, (_, i) =>
    `<i class="${i < cleared ? "is-cleared" : ""}"></i>`).join("");
  const status = cleared === LEVEL_COUNT ? "全部過關" : `已過 ${cleared} / ${LEVEL_COUNT} 關`;
  return tile({
    title: theme.title,
    color: id,
    href: `#levels-${id}`,
    note,
    art: `<span class="mission-scene" aria-hidden="true"><img src="assets/home-mascot-${mascot}.webp" alt="" width="384" height="384">${tileIcon(theme.icon)}</span>`,
    progress: `<span class="mission-progress"><span class="mission-meter" aria-hidden="true">${steps}</span>${status}<span aria-hidden="true">›</span></span>`,
  });
}

export function practice() {
  return `<section class="ios-screen practice-screen" aria-labelledby="practice-title">
    <div class="ios-title">
      <h1 id="practice-title">選練習主題</h1>
      <div class="practice-wallet"><span>一關一題</span><span>我的錢包 <strong data-shared-wallet>${formatMoney(getWalletBalance())}</strong></span></div>
    </div>
    <div class="ios-grid">
      ${mission("line", "cat", "投票連結、假客服、高薪打工")}
      ${mission("call", "shiba", "「猜猜我是誰」換號碼借錢")}
      ${mission("shop", "bear", "點出網頁裡可疑的地方")}
      ${tile({ title: "隨機練習", icon: "play", color: "random", start: "random", note: "三種詐騙各抽一題" })}
    </div>
  </section>`;
}
