import { answerSummarySpeech } from "../components/answer-summary.js?v=20261219-wallet";

// Short spoken directions avoid reading decorative icons or closed details.
export function pageNarration(hash, main) {
  const answer = answerSummarySpeech(main);
  if (answer) return answer;
  const round = main.querySelector(".round-result");
  if (round) {
    const recap = [...round.querySelectorAll("h1, :scope > p, li")].map(spokenText).join("。");
    return recap.replace(/([！？])。/g, "$1").replaceAll("・", "，")
      .replace(/NT\$([\d,]+)/g, (_, amount) => amount.replaceAll(",", "") + " 元").replace(/([^。！？])$/, "$1。");
  }
  switch (hash.replace(/^#/, "")) {
    case "practice":
      return `請選一個練習主題。主題有 LINE 詐騙情境、熟人來電借錢、假購物網站找碴，也可以按隨機練習。${spokenText(main.querySelector(".practice-wallet"))}。`;
    case "shop":
      return main.querySelector("[data-shop-speech]")?.innerText || "假購物網站找碴練習。";
    case "rewards":
    case "review":
      return `我的成績。${[...main.querySelectorAll(".results-summary p, .results-takeaways li, .score-card h3, .score-card .score-progress, .score-card .score-grade, .results-badges-heading p")].map(spokenText).join("。").replaceAll("！。", "！")}。可以按主題按鈕查看關卡，也可以按今日複習。`;
    case "guide":
      return [
        ...[...main.querySelectorAll(".guide-intro h1, .guide-intro p, .demo h2, .demo h3, .demo p, .demo-actions button, .guide-step h3, .guide-step p, .guide-sdg h2, .guide-sdg-lead, .guide-sdg-card h3, .guide-speech[open] summary, .guide-speech[open] p")]
          .map(spokenText),
        "想自己挑題，請按選練習主題",
      ].join("。") + "。";
    case "sdgs":
      return [...main.querySelectorAll(".sdgs-page h1, .sdgs-page .guide-intro p, .sdgs-page h2, .sdgs-why-list li, .guide-sdg-tag, .guide-sdg-card h3, .sdgs-goal, .sdgs-points li, .sdgs-help p")]
        .map(spokenText).join("。") + "。";
    case "mistakes":
      return [...main.querySelectorAll(".mistakes-page h1, .mistake-count, .review-group h2, .review-intro li, .mistake-card h3, .mistake-card p, .mistakes-page .score-go, .review-rules[open] li")]
        .filter((node) => !node.closest("details:not([open])"))
        .map(spokenText).join("。") + "。";
    default:
      if (main.querySelector("[data-resume]")) {
        return `上次的練習還沒結束。按「繼續練習」，回到${spokenText(main.querySelector("[data-resume] .start-copy > span")).replace(/(\d+)\s*\/\s*(\d+) 題/, "$1 題，共 $2 題")}。`;
      }
      if (hash.startsWith("#levels-"))
        return [...main.querySelectorAll(".levels-head h1, .level-start-next, .level-banner, .level-wallet, .level-result-badge, .level-result h2, .level-result-copy p, .level-board-progress-label, .level-number, .level-status, .level-title, .level-card-note, .level-card-prerequisite")].map((node) => node.innerText.replace(/[→]/g, "").replace(/\s+/g, "")).join("。");
      return "這裡可以練習辨認詐騙，保護自己的錢。按開始練習，有待複習的題目就先複習，沒有的話就從三種詐騙各抽一題。想闖關，請按選練習主題。也可以看我的成績，或按試玩與說明，試玩不扣我的錢包。";
  }
}

function spokenText(node) {
  return (node?.innerText || "").trim().replace(/\s*\n\s*/g, "。").replace(/\s*[。›]$/, "");
}
