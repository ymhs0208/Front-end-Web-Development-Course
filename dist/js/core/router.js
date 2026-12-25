import { $ } from "./dom.js?v=20261212";
import { home } from "../pages/home.js?v=20261212b";
import { practice } from "../pages/practice.js?v=20261219-call";
import { mistakePage } from "../pages/mistakes.js?v=20261212b";
import { rewardsPage } from "../pages/rewards.js?v=20261219-call";
import { levelsPage } from "../pages/levels.js?v=20261219-wallet";
import { guide } from "../pages/guide.js?v=20261219-wallet";
import { sdgsPage } from "../pages/sdgs.js?v=20261219-wallet";
import { stopSpeech } from "../features/accessibility.js?v=20261212b";
import { playSceneMotion } from "../features/game-motion.js?v=clear-verdict";
import { formatMoney } from "./money.js?v=welcome-wallet";
import { getWalletBalance, themeForQuestion, WALLET_STORAGE_KEY } from "./levels.js?v=20261219-wallet";
import { pixelIcon } from "../components/pixel-art.js?v=20261212";
export function createRouter(exercise, shop) {
  // Revisiting a page unwinds the path so repeated 返回 always makes progress.
  const trail = ["#home"];
  function visit(hash) {
    const index = trail.indexOf(hash);
    if (index < 0) trail.push(hash);
    else trail.length = index + 1;
  }
  const PRACTICE_KEYS = ["exercise", "explanation", "shop"];
  function backTarget(key) {
    if (key === "home") return null;
    if (key === "practice") return "#home";
    if (key.startsWith("levels-")) return "#practice";
    if (PRACTICE_KEYS.includes(key)) return "leave";
    const previous = trail.at(-2) || "#home";
    // Going back into a practice screen only makes sense while that practice is still open.
    const previousKey = previous.slice(1);
    if (previousKey === "shop" && !shop?.getSession?.()) return "#home";
    if ((previousKey === "exercise" || previousKey === "explanation") && !exercise.getSession()) return "#home";
    return previous;
  }
  function updateNav(key) {
    // Phones keep the reading settings folded in practice too, so the question starts higher up.
    // Computer call questions keep the folded menu until 1120px so the wallet and 回首頁 stay on one row.
    const callQuestion = document.body.classList.contains("is-call-question");
    const computerCall = callQuestion && window.innerWidth >= 861 && window.innerHeight > 500;
    const useCompactHeader = !PRACTICE_KEYS.includes(key) || window.innerWidth < 1060 || (computerCall && window.innerWidth < 1120);
    const header = document.querySelector(".site-header-inner");
    const options = header?.querySelector(".site-reading-options");
    const panel = options?.querySelector(".site-reading-panel");
    const read = document.querySelector("#pageReadBtn");
    const settings = document.querySelector(".site-reading-settings");
    if (options && panel && read && settings) {
      options.hidden = !useCompactHeader;
      if (useCompactHeader && read.parentElement !== panel) panel.append(read, settings);
      else if (!useCompactHeader && read.parentElement !== header) {
        header.insertBefore(read, options);
        header.insertBefore(settings, options);
      }
    }
    document.body.classList.toggle("has-compact-header", useCompactHeader);
    const toTop = document.querySelector("#toTop");
    if (toTop) toTop.hidden = !["rewards", "guide", "sdgs", "mistakes"].includes(key);
    const back = document.querySelector("#navBack");
    if (back) {
      const target = backTarget(key);
      const footerNav = document.querySelector(".float-nav");
      const useHeader = PRACTICE_KEYS.includes(key);
      const holder = useHeader ? header : footerNav;
      if (holder && back.parentElement !== holder) {
        if (useHeader) {
          const settingsHere = holder.querySelector(":scope > .site-reading-settings");
          holder.insertBefore(back, settingsHere || holder.querySelector(":scope > .site-reading-options"));
        }
        else holder.append(back);
      }
      back.hidden = !target || key.startsWith("levels-");
    }
    // The footer's 使用說明 link is pointless on the guide itself.
    const link = document.querySelector("footer .footer-link");
    if (link) link.hidden = key === "guide" || key === "home";
  }
  function syncWalletText(root) {
    const money = formatMoney(getWalletBalance());
    root.querySelectorAll("[data-shared-wallet]").forEach((amount) => {
      if (amount.textContent !== money) amount.textContent = money;
    });
  }

  // Move the shared wallet out of the simulated screen.
  function liftWallet(shell, hud) {
    const sync = () => {
      if (shell.querySelector(".round-result")) {
        hud.replaceChildren();
        return;
      }
      const bars = shell.querySelectorAll(".branch-money");
      if (!bars.length) return;
      syncWalletText(bars[0]);
      hud.replaceChildren(bars[0]);
      const round = exercise.getSession();
      if (hud.id === "exerciseHud" && round?.randomPractice && !round.complete) {
        const path = round.qs.map((question, i) => {
          const theme = themeForQuestion(question.id);
          const outcome = round.outcomes[i];
          const state = outcome === true ? "safe" : outcome === false ? "retry" : i === round.index ? "current" : "upcoming";
          const label = outcome === true ? "答對" : outcome === false ? "待複習" : i === round.index ? "進行中" : "待練習";
          return `<li class="is-${state}" aria-label="第 ${i + 1} 題，${theme.title}，${label}">${pixelIcon(outcome === true ? "check" : theme.icon, { size: 2 })}</li>`;
        }).join("");
        hud.insertAdjacentHTML("beforeend", `<div class="round-progress"><span>${round.reviewPractice ? "今日複習" : "隨機練習"} ${round.index + 1} / ${round.qs.length}</span><ol aria-label="本輪進度">${path}</ol></div>`);
      }
      bars.forEach((bar, index) => index && bar.remove());
    };
    sync();
    new MutationObserver(sync).observe(shell, { childList: true, subtree: true });
  }
  function render() {
    const session = exercise.getSession();
    // The call question may have parked the wallet in the header; each page draws its own.
    document.getElementById("headerWallet")?.replaceChildren();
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
    visit(`#${key}`);
    document.body.classList.toggle(
      "is-exercising",
      key === "exercise" || key === "explanation",
    );
    document.body.classList.toggle("is-home", key === "home");
    document.body.classList.toggle("is-guide", key === "guide");
    document.body.classList.toggle("is-level-map", key.startsWith("levels-"));
    document.body.classList.toggle("is-shopping", key === "shop");
    if (key !== "exercise") document.body.classList.remove("is-call-fullscreen", "is-call-question");
    // Leaving a practice screen: silence its ringtones and timers (progress is kept).
    if (key !== "exercise" && key !== "explanation") exercise.pause?.();
    const pages = {
      home: () => home(session),
      practice,
      mistakes: mistakePage,
      rewards: rewardsPage,
      guide,
      sdgs: sdgsPage,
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
    const main = $("#main");
    const isMap = key.startsWith("levels-");
    const unlockedLevel = isMap && main.querySelector("[data-just-unlocked]") ? main.querySelector(".level-start-next")?.dataset.level : null;
    const playPageMotion = () => playSceneMotion(main, isMap ? "map" : key, unlockedLevel ? `${key}:unlock:${unlockedLevel}` : key);
    const claim = main.querySelector("[data-reward-claim]");
    if (claim) claim.addEventListener("vault:reward-closed", playPageMotion, { once: true });
    else playPageMotion();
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
        mistakes: "今日複習",
        rewards: "我的成績",
        guide: "使用說明",
        sdgs: "我們和 SDGs",
      }[key] || (key.startsWith("levels-") ? "選擇關卡" : "安心學防詐")) + "｜金庫防爆特攻隊";
  }
  let lastNarrow = null;
  function init() {
    // The cover fills the screen under the header; CSS reads the header height from --site-header-h.
    const siteHeader = document.querySelector(".site-header");
    if (siteHeader && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        document.documentElement.style.setProperty("--site-header-h", `${siteHeader.offsetHeight}px`);
      }).observe(siteHeader);
    }
    window.addEventListener("resize", () => {
      const narrow = window.innerWidth < 1060;
      const callCompact = document.body.classList.contains("is-call-question")
        && window.innerWidth >= 861 && window.innerWidth < 1120 && window.innerHeight > 500;
      const signature = `${narrow}:${callCompact}`;
      if (signature === lastNarrow) return;
      lastNarrow = signature;
      updateNav(location.hash.slice(1) || "home");
    });
    window.addEventListener("hashchange", () => {
      if (location.hash !== trail.at(-1)) {
        const options = document.querySelector(".site-reading-options");
        if (options) options.open = false;
      }
      stopSpeech();
      render();
      window.scrollTo(0, 0);
      const main = $("#main");
      if (!main.querySelector('[aria-modal="true"]')) main.focus({ preventScroll: true });
    });
    window.addEventListener("vault:levels-changed", () => {
      if (location.hash.startsWith("#levels-") || location.hash === "#rewards") render();
    });
    window.addEventListener("vault:result-saved", () => {
      if (!["#exercise", "#shop"].includes(location.hash)) render();
    });
    window.addEventListener("storage", (event) => {
      if (event.key === WALLET_STORAGE_KEY || event.key === null) syncWalletText($("#main"));
    });
    render();
  }
  return { render, init, backTarget: () => backTarget(location.hash.slice(1) || "home") };
}
