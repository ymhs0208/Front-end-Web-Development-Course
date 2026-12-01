import { $ } from "./dom.js?v=nav-3";
import { home } from "../pages/home.js?v=nav-3";
import { practice } from "../pages/practice.js?v=rp-20261201";
import { mistakePage } from "../pages/mistakes.js?v=nav-3";
import { rewardsPage } from "../pages/rewards.js?v=nav-3";
import { levelsPage } from "../pages/levels.js?v=nav-3";
import { guide } from "../pages/guide.js?v=nav-3";
import { stopSpeech } from "../features/accessibility.js?v=nav-3";
export function createRouter(exercise, shop) {
  // The screen before the current one (used by 返回 on 使用說明 / 我的成績).
  let currentHash = location.hash || "#home";
  let previousHash = "#home";
  const PRACTICE_KEYS = ["exercise", "explanation", "shop"];
  function backTarget(key) {
    if (key === "home") return null;
    if (key === "practice") return "#home";
    if (key.startsWith("levels-")) return "#practice";
    if (key === "mistakes") return "#rewards";
    if (PRACTICE_KEYS.includes(key)) return "leave";
    const previous = previousHash && previousHash !== `#${key}` ? previousHash : "#home";
    // Going back into a practice screen only makes sense while that practice is still open.
    const previousKey = previous.slice(1);
    if (previousKey === "shop" && !shop?.getSession?.()) return "#home";
    if ((previousKey === "exercise" || previousKey === "explanation") && !exercise.getSession()) return "#home";
    return previous;
  }
  function updateNav(key) {
    const back = document.querySelector("#navBack");
    if (back) {
      const target = backTarget(key);
      back.hidden = !target;
      back.dataset.target = target || "";
    }
    // The footer's 使用說明 link is pointless on the guide itself.
    const link = document.querySelector("footer .footer-link");
    if (link) link.hidden = key === "guide";
  }
  // Keep 我的金錢 out of the question: move the wallet bar into a strip above the panel.
  function liftWallet(shell, hud) {
    const sync = () => {
      const bars = shell.querySelectorAll(".branch-money");
      if (!bars.length) return;
      hud.replaceChildren(bars[0]);
      bars.forEach((bar, index) => index && bar.remove());
    };
    sync();
    new MutationObserver(sync).observe(shell, { childList: true, subtree: true });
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
        `<section class="exercise-page"><div class="exercise-hud" id="exerciseHud"></div><div class="exercise-shell" id="quizBody"></div></section>`;
      liftWallet($("#quizBody"), $("#exerciseHud"));
      exercise.render();
    } else if (key === "shop" && shop) {
      $("#main").innerHTML =
        `<section class="exercise-page shop-page"><div class="exercise-hud" id="shopHud"></div><div class="exercise-shell" id="shopBody"></div></section>`;
      liftWallet($("#shopBody"), $("#shopHud"));
      shop.render();
    } else if (key.startsWith("levels-")) {
      $("#main").innerHTML = levelsPage(key.slice("levels-".length)) || home();
    } else {
      $("#main").innerHTML = (pages[key] || home)();
    }
    updateNav(key);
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
  return { render, init, backTarget: () => backTarget(location.hash.slice(1) || "home") };
}
