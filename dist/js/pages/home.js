import { tileIcon } from "../components/tiles.js?v=nav-3";
import { pixelCloud, pixelStreet } from "../components/pixel-art.js?v=mascot-greetings";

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

// Cover page: big title on a pixel sky, one start button, and a Taichung street.
export function home() {
  return `<section class="welcome-home senior-home pixel-home" aria-labelledby="welcome-title">
    <div class="pixel-sky" aria-hidden="true"><span class="cloud cloud-1">${pixelCloud(7)}</span><span class="cloud cloud-2">${pixelCloud(5)}</span><span class="cloud cloud-3">${pixelCloud(6)}</span></div>
    <div class="home-main">
      <div class="home-intro"><h1 id="welcome-title" class="pixel-headline"><span>認識詐騙，</span><span>保護你的錢</span></h1><p class="home-direction">用生活情境練習防詐，不用付錢。</p></div>
      <div class="home-start">
        <button type="button" class="primary home-start-button" data-start="random">
          <span class="start-copy"><strong>開始闖關</strong><span>隨機出題</span></span>
          <span class="start-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    </div>
    <nav class="home-shortcuts" aria-label="其他功能">
      <a href="#practice">${tileIcon("grid")}<span>選練習主題</span><span class="shortcut-arrow" aria-hidden="true">›</span></a>
      <a href="#rewards">${tileIcon("award")}<span>我的成績</span><span class="shortcut-arrow" aria-hidden="true">›</span></a>
      <a href="#guide">${tileIcon("help")}<span>使用說明</span><span class="shortcut-arrow" aria-hidden="true">›</span></a>
    </nav>${pixelStreet()}
  </section>`;
}
