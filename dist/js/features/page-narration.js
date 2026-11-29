// Short spoken directions avoid reading decorative icons or closed details.
export function pageNarration(hash, main) {
  switch (hash.replace(/^#/, "")) {
    case "practice":
      return "請選一個主題闖關。每個主題有三關，一關一題，要先過第一關，才能玩下一關。答錯會扣一百元，三關共用一個錢包。主題有：LINE 詐騙情境、熟人來電借錢、假購物網站找碴，也可以按隨機練習。";
    case "shop":
      return main.querySelector("[data-shop-speech]")?.innerText || "假購物網站找碴練習。";
    case "rewards":
    case "review":
      return `我的成績。${[...main.querySelectorAll(".score-card h2, .score-card .score-grade, .score-card .score-progress, .score-card .score-money")].map((node) => node.innerText).join("。")}。`;
    case "guide":
      return "先按開始闖關，選一個主題，從第一關開始。慢慢看，選一個答案。看完解說就過關了，答錯只會扣錢。";
    case "mistakes":
      return main.innerText;
    default:
      if (hash.startsWith("#levels-"))
        return [...main.querySelectorAll(".levels-head h1, .level-banner, .level-wallet, .level-node .level-number, .level-node .level-status, .level-result h2, .level-result-money")].map((node) => node.innerText.replace(/\s+/g, "")).join("。");
      return "這裡可以練習辨認詐騙，保護自己的錢。請按開始闖關，選一個主題，一關一關守住錢包。也可以看我的成績或操作說明。";
  }
}
