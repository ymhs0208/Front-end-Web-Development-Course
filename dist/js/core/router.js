import { $ } from "./dom.js?v=job-9-4";
import { home } from "../pages/home.js?v=levels-2";
import { practice } from "../pages/practice.js?v=levels-2";
import { mistakePage } from "../pages/mistakes.js?v=pixel-21";
import { rewardsPage } from "../pages/rewards.js?v=pixel-21";
import { levelsPage } from "../pages/levels.js?v=pixel-21";
import { guide } from "../pages/guide.js?v=pixel-2";
import { stopSpeech } from "../features/accessibility.js?v=pixel-21";
export function createRouter(exercise, shop) {
  // Where the guide's "返回上一頁" goes: the screen the user was on before opening the guide.
  let currentHash = location.hash || "#home";
  let previousHash = "#home";
  function updateFooterLink(key) {
    const link = document.querySelector("footer .footer-link");
    if (!link) return;
    if (key === "guide") {
      const back = previousHash && previousHash !== "#guide" ? previousHash : "#home";
      link.href = back;
      link.innerHTML = '<span aria-hidden="true">‹</span> 返回上一頁';
      link.setAttribute("aria-label", "返回上一頁");
      link.dataset.footerBack = "1";
    } else {
      link.href = "#guide";
      link.textContent = "使用說明 ↗";
      link.removeAttribute("aria-label");
      delete link.dataset.footerBack;
    }
  }
  function render() {
    const session = exercise.getSession();
    let key = location.hash.slice(1) || "home";
    if (key === "review") {
      history.replaceState(null, "", "#rewards");
      key = "rewards";
    }
    if (key === "explanation" && !exercise.canShowExplanation()) {
      history.replaceState(null, "", "#practice");
      key = "practice";
    }
    if (key === "exercise" && !session) {
      history.replaceState(null, "", "#practice");
      key = "practice";
    }
    document.body.classList.toggle(
      "is-exercising",
      key === "exercise" || key === "explanation",
    );
    document.body.classList.toggle("is-home", key === "home");
    document.body.classList.toggle("is-shopping", key === "shop");
    // Leaving a practice screen: silence its ringtones and timers (progress is kept).
    if (key !== "exercise" && key !== "explanation") exercise.pause?.();
    const pages = {
      home,
      practice,
      mistakes: mistakePage,
      rewards: rewardsPage,
      guide,
    };
    if (key === "exercise" || key === "explanation") {
      $("#main").innerHTML =
        `<section class="exercise-page"><div class="exercise-shell" id="quizBody"></div></section>`;
      exercise.render();
    } else if (key === "shop" && shop) {
      $("#main").innerHTML =
        `<section class="exercise-page shop-page"><div class="exercise-shell" id="shopBody"></div></section>`;
      shop.render();
    } else if (key.startsWith("levels-")) {
      $("#main").innerHTML = levelsPage(key.slice("levels-".length)) || home();
    } else {
      $("#main").innerHTML = (pages[key] || home)();
    }
    updateFooterLink(key);
    document.querySelectorAll("nav a").forEach((a) => {
      const active =
        a.hash ===
        "#" +
          (key === "exercise" || key === "explanation" || key === "shop" || key.startsWith("levels-")
            ? "practice"
            : key === "mistakes"
              ? "rewards"
              : key);
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title =
      ({
        home: "安心學防詐",
        practice: "情境練習",
        exercise: session?.complete ? "練習成果" : "正在練習",
        explanation: "作答解析",
        shop: "假購物網站找碴",
        mistakes: "錯題筆記",
        rewards: "我的獎勵",
        guide: "使用說明",
      }[key] || (key.startsWith("levels-") ? "選擇關卡" : "安心學防詐")) + "｜金庫防爆特攻隊";
  }
  function init() {
    window.addEventListener("hashchange", () => {
      if (location.hash !== currentHash) {
        if (currentHash !== "#guide") previousHash = currentHash;
        currentHash = location.hash || "#home";
      }
      stopSpeech();
      render();
      window.scrollTo(0, 0);
      $("#main").focus({ preventScroll: true });
    });
    window.addEventListener("vault:levels-changed", () => {
      if (location.hash.startsWith("#levels-") || location.hash === "#rewards") render();
    });
    window.addEventListener("vault:result-saved", () => {
      if (!["#exercise", "#shop"].includes(location.hash)) render();
    });
    render();
  }
  return { render, init };
}
