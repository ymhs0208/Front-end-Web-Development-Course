import { answerSummarySpeech } from "../components/answer-summary.js?v=20261212c";

// Short spoken directions avoid reading decorative icons or closed details.
export function pageNarration(hash, main) {
  const answer = answerSummarySpeech(main);
  if (answer) return answer;
  switch (hash.replace(/^#/, "")) {
    case "practice":
      return `請選一個練習主題。主題有 LINE 詐騙情境、熟人來電借錢、假購物網站找碴，也可以按隨機練習。${spokenText(main.querySelector(".practice-wallet"))}。`;
    case "shop":
      return main.querySelector("[data-shop-speech]")?.innerText || "假購物網站找碴練習。";
    case "rewards":
    case "review":
      return `我的成績。${[...main.querySelectorAll(".results-summary p, .score-card h3, .score-card .score-progress, .score-card .score-grade, .results-badges-heading p")].map(spokenText).join("。")}。每個主題都有按鈕，可以開始或繼續闖關。也可以複習 LINE 錯題。`;
    case "guide":
      return [
        ...[...main.querySelectorAll(".guide-intro h1, .guide-intro p, .guide-step h3, .guide-step p, .guide-sdg h2, .guide-sdg-lead, .guide-sdg-card h3, .guide-speech[open] summary, .guide-speech[open] p")]
          .map(spokenText),
        "想自己挑題，請按選練習主題",
      ].join("。") + "。";
    case "sdgs":
      return [...main.querySelectorAll(".sdgs-page h1, .sdgs-page .guide-intro p, .sdgs-page h2, .sdgs-why-list li, .guide-sdg-tag, .guide-sdg-card h3, .sdgs-goal, .sdgs-points li, .sdgs-help p")]
        .map(spokenText).join("。") + "。";
    case "mistakes":
      return [...main.querySelectorAll(".mistakes-page h1, .mistake-count, .mistake-card h2, .mistake-card p, .mistakes-page .score-go")]
        .filter((node) => !node.closest("details:not([open])"))
        .map(spokenText).join("。") + "。";
    default:
      if (hash.startsWith("#levels-"))
        return [...main.querySelectorAll(".levels-head h1, .level-start-next, .level-banner, .level-wallet, .level-result-badge, .level-result h2, .level-result-copy p, .level-board-progress-label, .level-number, .level-status, .level-title, .level-card-note, .level-card-prerequisite")].map((node) => node.innerText.replace(/[→]/g, "").replace(/\s+/g, "")).join("。");
      return "這裡可以練習辨認詐騙，保護自己的錢。按開始練習，三種詐騙各抽一題。想自己挑，就按選練習主題。也可以看我的成績或使用說明。";
  }
}

function spokenText(node) {
  return (node?.innerText || "").trim().replace(/\s*\n\s*/g, "。").replace(/\s*[。›]$/, "");
}
