import { tile } from "../components/tiles.js?v=nav-3";

// Each theme opens its level map (three levels, one question each). Random practice draws one existing question per theme and avoids the previous draw.
export function practice() {
  return `<section class="ios-screen practice-screen"><div class="ios-title"><h1>選一個主題闖關</h1><p>每個主題 3 關，一關一題。答錯扣 NT$100，三關共用一個錢包。</p></div><div class="ios-grid">${tile({ title: "LINE 詐騙情境", description: "3 關：寵物投票、假客服、假工作", icon: "line", color: "green", href: "#levels-line" })}${tile({ title: "熟人來電借錢", description: "3 關：每關一通電話，從 NT$300 開始", icon: "phone", color: "green", href: "#levels-call" })}${tile({ title: "假購物網站找碴", description: "3 關：在虛構網站點出可疑處", icon: "shop", color: "purple", href: "#levels-shop" })}${tile({ title: "隨機練習", description: "三個主題各抽 1 題；下一輪避開本輪題目", icon: "play", color: "purple", start: "random" })}</div><p class="ios-reassurance">全部都是練習，不需要填資料或付款。</p></section>`;
}
