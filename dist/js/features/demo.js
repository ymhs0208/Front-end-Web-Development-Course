import { pixelIcon } from "../components/pixel-art.js?v=20261212";
import { renderAnswerArt } from "../components/answer-summary.js?v=20261219-wallet";
import { isSpeaking, say, stopSpeech } from "./accessibility.js?v=20261212b";

const steps = {
  read: ["phone", "第 1 步　看來電", "對方說：「我是你姪子，急著用錢，快匯給我！」", [["choose", "看有哪些做法"]]],
  choose: ["magnifier", "第 2 步　選做法", "有人打電話急著借錢，你會怎麼做？", [["retry", "馬上匯款"], ["safe", "先掛電話，再查證"]]],
  retry: [null, "答錯了，再想一想", "對方可能是假冒的親友。先別匯款，掛電話後再查證。", [["choose", "再選一次"]]],
  safe: [null, "第 3 步　答對了！", "你守住錢了！先掛電話，再用通訊錄裡原本的號碼打給親友，確認是不是本人。", [["read", "再看一次"]]],
};

export function demoContent(step = "read") {
  const [icon, title, message, actions] = steps[step];
  const image = icon ? `<span class="demo-icon" aria-hidden="true">${pixelIcon(icon)}</span>` : renderAnswerArt("call", step === "safe");
  const progress = step === "read" ? 1 : step === "safe" ? 3 : 2;
  return `<div class="demo-progress" data-step="${step}" aria-hidden="true">${[1,2,3].map(n => `<i class="${n <= progress ? "lit" : ""}"></i>`).join("")}</div>
    <div class="demo-caption">${image}
    <h3 tabindex="-1" aria-describedby="demo-copy">${title}</h3></div>
    <p id="demo-copy">${message}</p>
    <button type="button" class="secondary demo-listen" data-demo-read data-idle-label="唸給我聽">唸給我聽</button>
    <div class="demo-actions">${actions.map(([next, label]) => `<button type="button" data-demo="${next}">${label}</button>`).join("")}
    ${step === "safe" ? '<a href="#practice">選練習主題 →</a>' : ""}</div>`;
}

export function initDemo() {
  document.addEventListener("click", (event) => {
    const read = event.target.closest("[data-demo-read]");
    if (read) {
      if (isSpeaking()) stopSpeech();
      else {
        const parts = read.closest(".demo-panel").querySelectorAll("h3, #demo-copy, .demo-actions button, .demo-actions a");
        say([...parts].map(node => node.textContent.replace(/[！。？→ ]+$/, "")).join("。"), true);
      }
      return;
    }
    const button = event.target.closest("[data-demo]");
    if (!button) return;
    stopSpeech();
    const panel = button.closest(".demo-panel");
    panel.innerHTML = demoContent(button.dataset.demo);
    panel.querySelector("h3").focus({ preventScroll: true });
    panel.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
}
