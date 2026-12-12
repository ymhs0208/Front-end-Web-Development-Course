import { renderWalletReminder } from "../components/wallet-reminder.js?v=20261212";
import { levelRetryLabel } from "../components/level-retry.js";
import { answerSummarySpeech, renderAnswerDetails, renderAnswerSummary, renderSuccessResult } from "../components/answer-summary.js?v=20261212";
import { playSceneMotion } from "./game-motion.js?v=clear-verdict";
import { $ } from "../core/dom.js?v=20261212";
import { formatMoney } from "../core/money.js?v=welcome-wallet";
import {
  allFlagsFound,
  createShopSession,
  currentScene,
  decide,
  dismissModal,
  goDecide,
  nextScene,
  tapSpot,
  useHint,
  validateShopSession,
} from "../core/shop-engine.js?v=20261212";
import { activeShopQuestionIds, bank, types } from "../data/questions.js?v=20261212";
import { flagIds, shopPlatforms } from "../data/shop-scenarios.js?v=nav-3";
import { getState, recordResult, recordShopResult } from "../core/store.js?v=nav-3";
import { LEVEL_COUNT, canPlayLevel, canReplayLevel, debitWallet, getWalletBalance, levelThemes, noteLevelReplay, recordLevelMiss, recordLevelResult, refillWalletIfEmpty, resetLevels } from "../core/levels.js?v=shared-wallet";
import { WRONG_ANSWER_IMAGE, renderMoneyBar } from "./branch-chat.js?v=20261212";
import { escapeHtml } from "./line-chat.js?v=20261212";
import { isSpeaking, say, stopSpeech } from "./accessibility.js?v=20261212b";
import { toast } from "../components/notifications.js?v=nav-3";

const SESSION_KEY = "vault-shop-session-v1";
const closeTipSelector = '[data-shop-action="close-tip"]';

function loadSession() {
  try {
    return validateShopSession(JSON.parse(sessionStorage.getItem(SESSION_KEY)), bank);
  } catch {
    return null;
  }
}
function storeSession(session) {
  try {
    if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Practice still works for this page view without session storage.
  }
}
const questionFor = (session) => bank.find((q) => q.id === session.ids[session.index]);
const findInstruction = "點一下你覺得可疑的地方。";

function spotState(session, id, spot) {
  if (session.found.includes(id)) return { cls: "is-flag", badge: "⚠ 可疑" };
  if (session.safeTaps.includes(id) && !spot.flag) return { cls: "is-ok", badge: "✓ 沒問題" };
  if (session.hintSpot === id) return { cls: "is-hint", badge: "👀 這裡" };
  return { cls: "", badge: "" };
}

const ART = {
  bag: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M42 44V34a18 18 0 0 1 36 0v10" fill="none" stroke="#3b3b3b" stroke-width="7" stroke-linecap="round"/><path d="M22 46h76l-8 58H30z" fill="#2f2f33"/><path d="M22 46h76l-3 14H25z" fill="#47474d"/><rect x="54" y="66" width="12" height="16" rx="3" fill="#c9a86a"/></svg>`,
  shoe: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M14 74c10 0 22-4 30-18l12 6c6 4 16 6 26 8 14 3 26 8 26 20v6H14z" fill="#f4f4f4" stroke="#333" stroke-width="4" stroke-linejoin="round"/><path d="M14 90h94v8H14z" fill="#333"/><path d="M50 64l6 10M60 66l5 9M70 68l4 9" stroke="#e03131" stroke-width="4" stroke-linecap="round"/></svg>`,
};

const ZONE = { url: "top", image: "media" };
const BELOW = new Set(["section", "chat", "system", "form"]);
const zoneOf = (kind) => ZONE[kind] || (BELOW.has(kind) ? "below" : "info");

function partBody(part) {
  const text = escapeHtml(part.text);
  const art = ART[part.art] || ART.bag;
  if (part.kind === "url")
    return `<span class="shop-url-lock" aria-hidden="true">🔒</span><span class="shop-url-text">${text}</span>`;
  if (part.kind === "image")
    return `<span class="shop-media-main" role="img" aria-label="${text}">${art}</span>`;
  if (part.kind === "buttons")
    return `<span class="shop-buy-buttons"><span class="shop-buy-cart">🛒 加入購物車</span><span class="shop-buy-now">直接購買</span></span>`;
  if (part.kind === "seller")
    return `<span class="shop-seller-avatar" aria-hidden="true">🏪</span><span class="shop-seller-text"><strong>${escapeHtml(part.name)}</strong><small>${text}</small></span>`;
  if (part.kind === "chat")
    return `<span class="shop-chat-who">${escapeHtml(part.who)}</span><span>${text}</span>`;
  if (part.kind === "row")
    return `<span class="shop-row-label">${escapeHtml(part.label)}</span><span class="shop-row-value">${text}</span>`;
  if (part.kind === "price")
    return `<span class="shop-price-badge">${escapeHtml(part.badge)}</span><span class="shop-price-original">原價 <del>$${escapeHtml(part.original)}</del></span><span class="shop-price-sale">$${escapeHtml(part.sale)}</span>`;
  return `<span>${text}</span>`;
}

function renderPart(part, scene, session, interactive) {
  if (part.kind === "section") return `<p class="shop-part-section">${escapeHtml(part.text)}</p>`;
  const spot = scene.spots[part.spot];
  if (!spot || !interactive)
    return `<div class="shop-spot shop-part-${part.kind}">${partBody(part)}</div>`;
  const state = spotState(session, part.spot, spot);
  const pressed = state.cls === "is-flag" || state.cls === "is-ok";
  return `<button type="button" class="shop-spot shop-part-${part.kind} ${state.cls}" data-shop-action="tap" data-spot="${part.spot}" aria-pressed="${pressed}"${session.lastSpot === part.spot ? " data-just-inspected" : ""}>${partBody(part)}${state.badge ? `<span class="shop-spot-badge">${state.badge}</span>` : ""}</button>`;
}

function renderScene(scene, session, interactive = true) {
  const platform = shopPlatforms[scene.platform] || shopPlatforms.mama;
  const zone = (name) =>
    scene.parts
      .filter((part) => zoneOf(part.kind) === name)
      .map((part) => renderPart(part, scene, session, interactive))
      .join("");
  const below = zone("below");
  return `<section class="shop-device shop-site shop-site-${scene.platform}" aria-label="虛構購物網站「${escapeHtml(platform.name)}」（練習畫面）"><div class="shop-brandbar" aria-hidden="true"><span class="shop-logo">${escapeHtml(platform.name)}<small>${escapeHtml(platform.tagline)}</small></span><span class="shop-search">🔍 ${escapeHtml(platform.search)}</span></div>${zone("top")}<div class="shop-product"><div class="shop-media">${zone("media")}</div><div class="shop-info">${zone("info")}</div></div>${below ? `<div class="shop-below">${below}</div>` : ""}</section>`;
}

// After a tap, the explanation floats at the bottom of the screen, so it is
// visible next to the spot that was tapped, however far down the page it is.
function renderFeedback(session, scene) {
  if (session.lastSpot) {
    const spot = scene.spots[session.lastSpot];
    const left = flagIds(scene).length - session.found.length;
    const status = left > 0 ? `還有 ${left} 個可疑處` : "全部找到了！可以按「去答題」。";
    return `<div class="shop-tip-pop ${spot.flag ? "is-flag" : "is-ok"}">
      <div class="shop-tip-text" role="status" aria-atomic="true">
        <div class="shop-tip-heading">
          <span class="shop-tip-mark" aria-hidden="true">${spot.flag ? "!" : "✓"}</span>
          <div><span class="shop-tip-label">${spot.flag ? "可疑線索" : "這裡沒問題"}</span><strong>${escapeHtml(spot.label)}</strong></div>
        </div>
        <p>${escapeHtml(spot.tip)}</p>
        <span class="shop-tip-progress">${status}</span>
      </div>
      <button type="button" class="shop-tip-close" data-shop-action="close-tip" aria-label="知道了，關閉線索說明">知道了</button>
    </div>`;
  }
  if (session.hintSpot)
    return `<div class="shop-feedback is-hint" role="status"><strong>👀 請選擇標示提示的位置</strong></div>`;
  return `<div class="shop-feedback" role="status"></div>`;
}

function renderShopSteps(stage) {
  return `<ol class="shop-steps" aria-label="練習步驟" role="list">
    <li${stage === "find" ? ' aria-current="step"' : ""}><span aria-hidden="true">1</span> 找線索</li>
    <li${stage === "decide" ? ' aria-current="step"' : ""}><span aria-hidden="true">2</span> 選做法</li>
  </ol>`;
}

function shopReadButton() {
  return '<button type="button" class="shop-read" data-shop-action="read" data-read data-idle-label="唸給我聽">唸給我聽</button>';
}

function renderFindActions(done, found = 1) {
  const decideButton = found
    ? '<button type="button" class="primary shop-decide" data-shop-action="decide">去答題 <span aria-hidden="true">→</span></button>'
    : '<button type="button" class="primary shop-decide" data-shop-action="decide" disabled>先找到 1 個可疑處</button>';
  return `${done ? "" : '<button type="button" class="shop-utility" data-shop-action="hint">給我提示</button>'}
    ${decideButton}`;
}

function renderFind(session, question, scene) {
  const total = flagIds(scene).length;
  const found = session.found.length;
  const done = allFlagsFound(session);
  const units = Array.from({ length: total }, (_, index) =>
    `<i${index < found ? ' class="is-found"' : ""}></i>`).join("");
  return `<section class="shop-task" aria-labelledby="shop-find-title">
    ${renderShopSteps("find")}
    <div data-shop-speech>
      <h1 id="shop-find-title" tabindex="-1">${escapeHtml(question.title)}</h1>
      <p>${findInstruction}</p>
    </div>
    <div class="shop-task-progress">
      <div class="shop-counter">
        <span>${done ? "線索全找到了" : `線索 <strong>${found} / ${total}</strong>`}</span>
        <span class="shop-counter-meter" aria-hidden="true">${units}</span>
      </div>
      ${shopReadButton()}
    </div>
    <div class="shop-task-actions">${renderFindActions(done, found)}</div>
  </section>
  ${renderFeedback(session, scene)}
  <p class="shop-fiction-note">練習畫面：「${escapeHtml(shopPlatforms[scene.platform]?.name || "")}」是虛構的購物平台，網址無法連線，和任何真實購物網站無關。</p>
  ${renderScene(scene, session)}
  <div class="shop-actions shop-actions-bottom" role="group" aria-label="找線索操作">${renderFindActions(done, found)}</div>`;
}

function renderDecide(session, question) {
  const choices = question.options.map((option, index) =>
    `<button type="button" class="shop-choice" data-shop-action="choose" data-option="${index}">
      <span class="shop-choice-number" aria-hidden="true">${index + 1}</span>
      <span>${escapeHtml(option)}</span>
      <span class="shop-choice-arrow" aria-hidden="true">›</span>
    </button>`).join("");
  return `<section class="shop-task shop-task-decide" aria-labelledby="shop-decide-title">
    ${renderShopSteps("decide")}
    <div data-shop-speech>
      <h1 id="shop-decide-title" tabindex="-1">你會怎麼做？</h1>
      <p class="shop-situation">${escapeHtml(question.text)}</p>
    </div>
  </section>
  <div class="shop-choices" role="group" aria-labelledby="shop-decide-title">${choices}</div>
  <div class="shop-actions">
    <button type="button" class="shop-utility" data-shop-action="back-to-find">再看一次購物畫面</button>
    ${shopReadButton()}
  </div>`;
}

function renderFlagList(session, scene) {
  return `<ul class="shop-flag-list">${flagIds(scene).map((id) => {
    const found = session.found.includes(id);
    return `<li class="${found ? "is-found" : "is-missed"}"><span aria-hidden="true">${found ? "✓" : "○"}</span> ${escapeHtml(scene.spots[id].label)}${found ? "" : "（漏掉）"}</li>`;
  }).join("")}</ul>`;
}

// The wrong-answer pop-up carries the reason itself, so nobody has to scroll to find it.
function wrongReason(session, question) {
  return question.reasons?.[session.choice] || question.trap;
}

function renderModal(session, question) {
  const empty = session.money === 0 && !session.replay;
  return renderWalletReminder({
    type: "shop",
    title: empty ? "練習金用完了" : "這次答錯了",
    returnLabel: empty ? session.level ? "返回關卡地圖" : "結束本次練習" : undefined,
    loss: session.lastMoneyLoss,
    balance: session.money,
    reason: wrongReason(session, question),
    // A wrong answer shows the 165 poster; the bankrupt picture is unchanged (still under team discussion).
    illustration: empty
      ? { src: "assets/free-money-meme.jpg?v=2", alt: "派大星在寫著「免費錢錢」的攤位，把一箱鈔票送給路人" }
      : WRONG_ANSWER_IMAGE,
  });
}

// Every option with its verdict and reason, so learners see why each wrong one fails,
// not only the one they picked.
function renderOptionReview(session, question) {
  const items = question.options.map((option, index) => {
    const right = index === question.answer;
    const picked = index === session.choice;
    const reason = right ? "這樣最安全。" : question.reasons?.[index] || question.trap;
    return `<li class="shop-option-review ${right ? "is-right" : "is-wrong"}${picked ? " is-picked" : ""}"><div class="shop-option-head"><span class="shop-option-mark" aria-hidden="true">${right ? "✓" : "✗"}</span><strong>${index + 1}. ${escapeHtml(option)}</strong>${picked ? `<span class="shop-option-picked">你選的</span>` : ""}</div><p><span class="visually-hidden">${right ? "正確：" : "錯誤："}</span>${escapeHtml(reason)}</p></li>`;
  });
  return `<ol class="shop-option-reviews">${items.join("")}</ol>`;
}

function renderResult(session, question, scene, position = {}) {
  const last = position.number !== undefined
    ? position.number === position.total
    : session.index + 1 === session.ids.length;
  const retry = session.level && session.correct === false;
  const nextLabel = session.level
    ? !session.replay && session.level === LEVEL_COUNT ? "看本主題成績" : "回關卡地圖"
    : last ? "看練習結果" : "下一題";
  const next = retry
    ? `<button class="level-retry" type="button" data-shop-action="next">${levelRetryLabel()}</button>`
    : `<button class="primary" type="button" data-shop-action="next">${nextLabel} <span aria-hidden="true">→</span></button>`;
  const content = {
    correct: session.correct,
    safety: question.options[question.answer],
    next,
    session,
    readButton: '<button class="secondary answer-summary-read" type="button" data-shop-action="read">唸解說給我聽</button>',
  };
  const details = `${renderAnswerDetails(`<p>${escapeHtml(question.explain)}</p>`)}
    ${renderAnswerDetails(renderOptionReview(session, question), "每個選項解析")}
    ${renderAnswerDetails(renderFlagList(session, scene), "可疑的地方")}`;
  if (session.correct) return renderSuccessResult({
    ...content, ...position, topic: types.shop.name, pageClass: "shop-result", details,
  });
  return `<article class="quiz-content answer-page shop-result" data-shop-speech>
    ${renderAnswerSummary(content)}${details}
  </article>${session.modalOpen ? renderModal(session, question) : ""}`;
}

function renderComplete(session) {
  const rows = session.results.map((result, index) =>
    `<li><span>第 ${index + 1} 題</span><strong>${result.correct ? "✓ 答對" : "再練練"}</strong></li>`,
  ).join("");
  return `<div class="quiz-content center result-page completion-card shop-complete" data-shop-speech><h1 tabindex="-1">完成了，真棒！</h1><p>錢包還有 <strong data-shared-wallet>${formatMoney(getWalletBalance())}</strong></p><ul class="shop-summary">${rows}</ul><div class="answer-actions"><button class="primary" type="button" data-shop-action="finish">看獎勵 <span aria-hidden="true">→</span></button><button class="secondary" type="button" data-shop-action="restart">再玩一次</button></div></div>`;
}

function speechFor(session) {
  if (!session) return "";
  if (session.complete) return `完成了，真棒！錢包還有新台幣${getWalletBalance()}元。`;
  const question = questionFor(session);
  const scene = currentScene(session);
  if (session.stage === "find") {
    const latest = session.lastSpot ? scene.spots[session.lastSpot] : null;
    const head = latest
      ? `${latest.flag ? latest.label : "沒問題"}。${latest.tip}`
      : `${question.title}。${findInstruction}`;
    return `${head}找到 ${session.found.length} 個，共 ${flagIds(scene).length} 個。`;
  }
  if (session.stage === "decide")
    return `${question.text}你會怎麼做？${question.options.map((o, i) => `${i + 1}，${o}`).join("。")}`;
  return session.modalOpen
    ? `答錯了。為什麼不行：${wrongReason(session, question)}`
    : `${session.correct ? "答對了" : "答錯了"}。安全的做法。${question.options[question.answer]}。`;
}

function animateShopScene(body, session) {
  if (session.modalOpen) return;
  const profile = session.complete || (session.stage === "result" && session.correct)
    ? "cleared"
    : session.stage === "result" ? "result" : "challenge";
  playSceneMotion(body, profile, `${session.ids[session.index]}|${session.stage}|${session.complete}`);
}

export function createShopController() {
  let session = loadSession();
  if (session && session.stage !== "result") session.money = getWalletBalance();

  function save() {
    storeSession(session);
  }
  // Stop reading the previous screen whenever the shop screen changes.
  let lastScreenKey = "";
  function render({ speak = true, focus = null } = {}) {
    const body = $("#shopBody");
    if (!body) return;
    const key = session ? [session.ids?.join(","), session.index, session.stage, session.complete, session.modalOpen, session.lastSpot, session.found?.length].join("|") : "";
    if (key !== lastScreenKey) {
      if (lastScreenKey) stopSpeech();
      lastScreenKey = key;
    }
    if (!session) {
      session = createShopSession(activeShopQuestionIds);
      session.money = refillWalletIfEmpty();
      save();
    }
    document.title = "假購物網站找碴｜金庫防爆特攻隊";
    const wallet = renderMoneyBar(session, "quiz-money");
    const header = `${wallet}<div class="quiz-top"><span>${types.shop.name}</span><span>${session.complete ? "練習結果" : session.level ? `第 ${session.level} 關` : `第 ${session.index + 1} / ${session.ids.length} 題`}</span></div>`;
    if (session.complete) body.innerHTML = `${header}${renderComplete(session)}`;
    else {
      const question = questionFor(session);
      const scene = currentScene(session);
      const progress = session.level ? "" : `<div class="exercise-progress" aria-hidden="true"><i style="width:${((session.index + 1) / session.ids.length) * 100}%"></i></div>`;
      const stage =
        session.stage === "find"
          ? renderFind(session, question, scene)
          : session.stage === "decide"
            ? renderDecide(session, question)
            : renderResult(session, question, scene);
      body.innerHTML = session.stage === "result" && session.correct ? `${wallet}${stage}` : `${header}${progress}${stage}`;
    }
    animateShopScene(body, session);
    const target = focus ? $(focus) : null;
    if (target) target.focus({ preventScroll: true });
    if (speak && getState().settings.voice) say(speechFor(session));
  }
  function start() {
    stopSpeech();
    session = createShopSession(activeShopQuestionIds);
    session.money = refillWalletIfEmpty();
    save();
    if (location.hash === "#shop") {
      render();
      window.scrollTo(0, 0);
    } else location.hash = "shop";
  }
  function startLevel(level, { replay = false } = {}) {
    if (replay ? !canReplayLevel("shop", level) : !canPlayLevel("shop", level)) return;
    stopSpeech();
    const next = createShopSession([levelThemes.shop.ids[level - 1]]);
    if (!next) return;
    session = { ...next, money: refillWalletIfEmpty(), level, replay };
    save();
    if (location.hash === "#shop") {
      render({ focus: ".shop-task h1" });
      window.scrollTo(0, 0);
    } else location.hash = "shop";
  }
  function saveResult(result) {
    try {
      recordShopResult(result);
      recordResult({ questionId: result.questionId, correct: result.correct });
    } catch {
      toast("這次購物練習結果無法儲存，仍可繼續練習。");
    }
  }
  function action(name, data = {}) {
    if (!session) return;
    if (name === "read") {
      if (isSpeaking()) stopSpeech();
      else say(answerSummarySpeech($("#shopBody")) || speechFor(session), true);
      return;
    }
    if (name === "restart") return start();
    if (name === "finish") {
      stopSpeech();
      session = null;
      save();
      location.hash = "rewards";
      return;
    }
    if (name === "tap") {
      const found = session.found.length;
      session = tapSpot(session, data.spot);
      save();
      render({ focus: closeTipSelector });
      if (session.found.length > found) playSceneMotion($("#shopBody"), "discovery");
    } else if (name === "close-tip") {
      const spotId = session.lastSpot;
      session = { ...session, lastSpot: null };
      save();
      render({ speak: false, focus: spotId ? `[data-spot="${spotId}"]` : null });
    } else if (name === "hint") {
      session = useHint(session);
      save();
      render({ speak: false, focus: session.hintSpot ? `[data-spot="${session.hintSpot}"]` : null });
      $(".shop-spot.is-hint")?.scrollIntoView({ block: "center", behavior: "instant" });
      if (getState().settings.voice) say("請選擇標示提示的位置。");
    } else if (name === "decide") {
      session = goDecide(session);
      save();
      render({ focus: "#shop-decide-title" });
      window.scrollTo(0, 0);
    } else if (name === "back-to-find" && session.stage === "decide") {
      session = { ...session, stage: "find" };
      save();
      render({ speak: false, focus: ".shop-task h1" });
      window.scrollTo(0, 0);
    } else if (name === "choose") {
      const current = { ...session, money: getWalletBalance() };
      const charge = session.level ? () => recordLevelMiss("shop", session.level) : debitWallet;
      const outcome = decide(current, questionFor(current), Number(data.option), charge);
      if (!outcome.result) return;
      session = outcome.session;
      save();
      saveResult(outcome.result);
      render({ focus: session.modalOpen ? "[data-shop-action='dismiss']" : ".shop-result h1" });
      window.scrollTo(0, 0);
    } else if (name === "dismiss") {
      if (session.money === 0 && !session.replay && session.modalOpen) {
        if (session.level) resetLevels("shop", "bankrupt");
        else refillWalletIfEmpty();
        leaveLevel();
        return;
      }
      session = dismissModal(session);
      save();
      render({ speak: false, focus: ".shop-result h1" });
    } else if (name === "next" && session.level && session.stage === "result" && !session.modalOpen && session.correct === false) {
      toast(`再試一次第 ${session.level} 關，答對才能過關。`);
      startLevel(session.level, { replay: session.replay === true });
    } else if (name === "next" && session.level && session.stage === "result" && !session.modalOpen) {
      if (session.replay) noteLevelReplay("shop", session.level);
      else recordLevelResult("shop", session.level, { correct: session.correct, moneyAfter: session.money, optionIndex: session.choice });
      stopSpeech();
      session = null;
      save();
      location.hash = "levels-shop";
    } else if (name === "next") {
      session = nextScene(session);
      save();
      render({ focus: session.complete ? ".shop-complete h1" : ".shop-task h1" });
      window.scrollTo(0, 0);
    }
  }
  // Leave the level from the 返回 button / header (after the confirmation).
  function leaveLevel() {
    if (!session) return;
    const destination = session.level ? "levels-shop" : "practice";
    stopSpeech();
    session = null;
    save();
    location.hash = destination;
  }
  return {
    start,
    startLevel,
    leaveLevel,
    render,
    action,
    pageSpeech: () => speechFor(session),
    getSession: () => (session ? structuredClone(session) : null),
  };
}

// Isolated controller for embedding the complete fake-shop flow inside another
// exercise. The original #shop controller above intentionally remains untouched.
export function createEmbeddedShopController({
  getBody = () => document.querySelector("#quizBody"),
  onComplete = () => {},
  onUpdate = () => {},
  onExhausted,
  charge,
  getBalance,
  session: initialSession = null,
  questionId = null,
  money = undefined,
  index = 0,
  total = undefined,
} = {}) {
  const body = typeof getBody === "function" ? getBody : () => getBody;
  let session = null;
  let disposed = false;
  let displayIndex = index;
  let displayTotal = total;
  if (initialSession) session = validateShopSession(initialSession, bank);
  if (!session) {
    const initialId = questionId || activeShopQuestionIds[0];
    session = createShopSession([initialId]);
    if (session && Number.isInteger(money) && money >= 0) session.money = money;
  }
  if (!session) throw new Error(`Unknown shop question: ${questionId}`);

  const snapshot = () => session ? structuredClone(session) : null;
  const notify = (detail = {}) => onUpdate({ ...detail, session: snapshot() });
  const render = ({ speak = false } = {}) => {
    const target = body();
    if (!target || !session || disposed) return;
    const q = questionFor(session);
    const scene = currentScene(session);
    const count = displayTotal ?? session.ids.length;
    const number = displayIndex + session.index + 1;
    const top = `<div class="quiz-top"><span>${escapeHtml(types.shop.name)}</span><span>第 ${number} / ${count} 題</span></div>`;
    const progress = `<div class="exercise-progress" aria-hidden="true"><i style="width:${Math.min(100, (number / Math.max(1, count)) * 100)}%"></i></div>`;
    const stage = session.stage === "find" ? renderFind(session, q, scene) : session.stage === "decide" ? renderDecide(session, q) : renderResult(session, q, scene, { number, total: count });
    const prefix = session.stage === "result" && session.correct ? "" : top + progress;
    target.innerHTML = `${renderMoneyBar(session, "quiz-money")}${prefix}${stage}`;
    animateShopScene(target, session);
    if (speak && getState().settings.voice) say(speechFor(session));
  };
  const act = (name, data = {}) => {
    if (disposed || !session) return;
    const lastSpot = session.lastSpot;
    const found = session.found.length;
    if (name === "read") {
      if (isSpeaking()) stopSpeech(); else say(answerSummarySpeech(body()) || speechFor(session), true);
      return;
    }
    if (name === "tap") session = tapSpot(session, data.spot);
    else if (name === "close-tip") session = { ...session, lastSpot: null };
    else if (name === "hint") session = useHint(session);
    else if (name === "decide") session = goDecide(session);
    else if (name === "back-to-find" && session.stage === "decide") session = { ...session, stage: "find" };
    else if (name === "choose") {
      const current = getBalance ? { ...session, money: getBalance() } : session;
      const outcome = decide(current, questionFor(current), Number(data.option), charge);
      if (!outcome.result) return;
      session = outcome.session;
      render();
      notify({ type: "answer", result: outcome.result });
      window.scrollTo(0, 0);
      body()?.querySelector(session.modalOpen ? "[data-shop-action='dismiss']" : ".shop-result h1")?.focus({ preventScroll: true });
      return;
    } else if (name === "dismiss") {
      if (session.money === 0 && session.modalOpen && onExhausted) {
        onExhausted();
        return;
      }
      session = dismissModal(session);
    }
    else if (name === "next" && session.stage === "result" && !session.modalOpen) {
      const completed = { questionId: session.ids[session.index], correct: session.correct, choice: session.choice, money: session.money, index: displayIndex + session.index, total: displayTotal ?? session.ids.length, result: session.results.at(-1), session: snapshot() };
      onComplete(completed);
      return;
    } else return;
    render();
    notify({ type: name });
    const target = body();
    if (name === "hint") {
      const hint = target?.querySelector(".shop-spot.is-hint");
      const control = hint || target?.querySelector('[data-shop-action="hint"]');
      control?.focus({ preventScroll: true });
      hint?.scrollIntoView({ block: "center", behavior: "instant" });
      if (getState().settings.voice) say("請選擇標示提示的位置。");
    } else if (name === "tap") {
      if (session.found.length > found) playSceneMotion(target, "discovery");
      target?.querySelector(closeTipSelector)?.focus({ preventScroll: true });
    } else if (name === "close-tip" && lastSpot) {
      target?.querySelector(`[data-spot="${lastSpot}"]`)?.focus({ preventScroll: true });
    } else if (name === "decide" || name === "back-to-find") {
      window.scrollTo(0, 0);
      target?.querySelector(name === "decide" ? "#shop-decide-title" : ".shop-task h1")?.focus({ preventScroll: true });
    } else if (name === "dismiss") {
      target?.querySelector(".shop-result h1")?.focus({ preventScroll: true });
    }
  };
  const clickHandler = (event) => {
    const button = event.target.closest?.("[data-shop-action]");
    if (!button || !body()?.contains(button)) return;
    event.stopPropagation();
    act(button.dataset.shopAction, { spot: button.dataset.spot, option: button.dataset.option });
  };
  body()?.addEventListener("click", clickHandler);
  render();
  return {
    render,
    action: act,
    getSession: snapshot,
    setSession(next, meta = {}) {
      const checked = validateShopSession(next, bank);
      if (!checked) throw new Error("Invalid shop session");
      session = checked;
      if (Number.isInteger(meta.index)) displayIndex = meta.index;
      if (Number.isInteger(meta.total)) displayTotal = meta.total;
      render();
      notify({ type: "restore" });
    },
    destroy() {
      disposed = true;
      body()?.removeEventListener("click", clickHandler);
      stopSpeech();
    },
  };
}
