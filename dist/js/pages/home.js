import { comfortControls } from "../features/comfort.js";
import { tileIcon } from "../components/tiles.js?v=20261212";
import { pixelCloud, pixelStreet } from "../components/pixel-art.js?v=20261212";
import { getState } from "../core/store.js?v=nav-3";
import { reviewShortcut } from "./mistakes.js?v=20261212b";
import { homeWallet } from "../features/wallet-welcome.js?v=20261219-call";

const FONT_LEVELS = ["大字", "更大", "特大", "最大"];

// Font size stays one tap away on the cover page (the header menu is easy to miss).
function homeFontControl() {
  const current = getState().settings.fontLevel;
  return `<div class="home-font" role="group" aria-labelledby="home-font-label">
    <span class="home-font-label" id="home-font-label">字體大小</span>
    ${FONT_LEVELS.map((label, level) => `<button type="button" class="home-font-option" data-font-level="${level}" aria-pressed="${level === current}" style="--font-step:${level}">${label}</button>`).join("")}
  </div>`;
}

export function toggleStreetMascot(button) {
  const street = button.closest(".pixel-street");
  const dialogue = street.querySelector(".pixel-street-dialogue");
  const active = street.querySelector('[data-mascot][aria-pressed="true"]');
  active?.setAttribute("aria-pressed", "false");
  const announcement = street.querySelector(".pixel-street-announcement");
  if (active === button) {
    dialogue.hidden = true;
    announcement.textContent = "";
    return;
  }
  const { mascot, mascotName, mascotLine } = button.dataset;
  button.setAttribute("aria-pressed", "true");
  dialogue.dataset.speaker = mascot;
  dialogue.querySelector("strong").textContent = mascotName;
  dialogue.querySelector("span").textContent = mascotLine;
  dialogue.hidden = false;
  announcement.textContent = `${mascotName}：${mascotLine}`;
  dialogue.scrollIntoView({ block: "nearest", behavior: "instant" });
}

export function home(session) {
  const resume = session?.randomPractice && !session.complete;
  const review = reviewShortcut();
  const due = Boolean(review?.dueCount);
  const reviewStatus = !resume && review && !due
    ? `<span>${review.label}${review.detail ? ` ・ ${review.detail}` : ""}</span>`
    : "";
  const practiceDescription = resume
    ? `${session.reviewPractice ? "今日複習" : "隨機練習"} 第 ${session.index + 1} / ${session.qs.length} 題${session.answered ? "解析" : ""}`
    : due ? `本輪 3 題，先複習 ${Math.min(3, review.dueCount)} 題` : "三種詐騙各抽一題";
  const action = resume ? "data-resume" : `data-start="${due ? "review" : "random"}"`;
  return `<section class="welcome-home senior-home pixel-home" aria-labelledby="welcome-title">
    <div class="city-cover">
      <div class="pixel-sky" aria-hidden="true"><span class="cloud cloud-1">${pixelCloud(8)}</span><span class="cloud cloud-2">${pixelCloud(5)}</span><span class="cloud cloud-3">${pixelCloud(6)}</span></div>
      <div class="home-main">
        <div class="home-intro">
          <h1 id="welcome-title" class="pixel-headline"><span>認識詐騙</span><span>保護你的錢</span></h1>
          <p class="home-direction">用生活情境練習防詐，不用付錢。</p>
        </div>
        <div class="home-start">
          <button type="button" class="primary home-start-button" ${action}>
            <span class="start-copy"><strong>${resume ? "繼續練習" : "開始練習"}</strong><span>${practiceDescription}</span>${reviewStatus}</span>
            <span class="start-arrow" aria-hidden="true">→</span>
          </button>
        </div>
        ${pixelStreet()}
      </div>
    </div>
    ${homeWallet()}
    <nav class="home-shortcuts" aria-label="其他功能">
      <a href="#practice">${tileIcon("grid")}<span>選練習主題</span><span class="shortcut-arrow" aria-hidden="true">›</span></a>
      <a href="#rewards">${tileIcon("award")}<span>我的成績</span><span class="shortcut-arrow" aria-hidden="true">›</span></a>
      <a href="#guide">${tileIcon("help")}<span>試玩與說明</span><span class="shortcut-arrow" aria-hidden="true">›</span></a>
    </nav>
    <div class="home-settings">${homeFontControl()}${comfortControls()}</div>
    <p class="home-sdg"><a href="#sdgs">對應 SDG 3 健康與福祉、SDG 4 優質教育 <span aria-hidden="true">›</span></a></p>
  </section>`;
}
