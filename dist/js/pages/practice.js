import { formatMoney } from "../core/money.js?v=welcome-wallet";
import { getWalletBalance } from "../core/levels.js?v=shared-wallet";
import { tile } from "../components/tiles.js?v=20261212";

// Each theme opens its level map (three levels, one question each). Random practice draws one existing question per theme and avoids the previous draw.
export function practice() {
  return `<section class="ios-screen practice-screen" aria-labelledby="practice-title">
    <div class="ios-title">
      <h1 id="practice-title">選練習主題</h1>
    </div>
    <div class="ios-grid">
      ${tile({ title: "LINE 詐騙情境", icon: "line", color: "green", href: "#levels-line", note: "投票連結、假客服、高薪打工" })}
      ${tile({ title: "熟人來電借錢", icon: "phone", color: "green", href: "#levels-call", note: "「猜猜我是誰」換號碼借錢" })}
      ${tile({ title: "假購物網站找碴", icon: "shop", color: "purple", href: "#levels-shop", note: "點出網頁裡可疑的地方" })}
      ${tile({ title: "隨機練習", icon: "play", color: "purple", start: "random", note: "三種詐騙各抽一題" })}
    </div>
    <p class="practice-wallet">一關一題 · 練習金 <strong data-shared-wallet>${formatMoney(getWalletBalance())}</strong></p>
  </section>`;
}
