import { taigiDigits, taigiPhrases, taigiQuestions } from "../data/taigi-speech.js?v=nav-3";
import { markTaigi } from "./taigi-text.js?v=nav-3";
import { STARTING_MONEY, WRONG_ANSWER_PENALTY } from "../core/money.js?v=nav-3";

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

export function renderMoneyBar(session, variant = "") {
  const money = Number.isInteger(session.money) ? session.money : STARTING_MONEY;
  return `<div class="branch-money ${variant}" role="status" aria-live="polite"><span class="branch-money-icon" aria-hidden="true">🪙</span><span class="branch-money-label">我的金錢</span><strong class="branch-money-value">NT$${money}</strong><small>答錯扣 NT$${WRONG_ANSWER_PENALTY}</small></div>`;
}

const PHONE_ICON = '<path d="M5.2 3.8 8.6 3l2.1 4.7-2.2 1.6a15 15 0 0 0 6.2 6.2l1.6-2.2 4.7 2.1-.8 3.4a2 2 0 0 1-2.2 1.5C9.3 19.2 4.8 14.7 3.7 6a2 2 0 0 1 1.5-2.2Z"/>';

export function branchCallerAvatar(question, size = "") {
  const verified = question?.verifiedCaller === true;
  return `<span class="branch-call-avatar${verified ? " is-verified" : ""}${size ? ` ${size}` : ""}" aria-hidden="true">${verified ? "哲" : "?"}</span>`;
}

const ICONS = {
  phone: PHONE_ICON,
  mute: '<path d="M9 5a3 3 0 0 1 6 0v6"/><path d="M15 13.5A3 3 0 0 1 9 11V9"/><path d="M5 11a7 7 0 0 0 11.5 5.3M19 11a7 7 0 0 1-.6 2.8M12 18v3M8.5 21h7M3 3l18 18"/>',
  keypad: '<g fill="currentColor" stroke="none"><circle cx="6" cy="4" r="1.7"/><circle cx="12" cy="4" r="1.7"/><circle cx="18" cy="4" r="1.7"/><circle cx="6" cy="10" r="1.7"/><circle cx="12" cy="10" r="1.7"/><circle cx="18" cy="10" r="1.7"/><circle cx="6" cy="16" r="1.7"/><circle cx="12" cy="16" r="1.7"/><circle cx="18" cy="16" r="1.7"/><circle cx="12" cy="21.5" r="1.7"/></g>',
  speaker: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  add: '<path d="M12 4v16M4 12h16"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5" fill="currentColor" stroke="none"/><path d="m16.5 10.5 5-3v9l-5-3Z" fill="currentColor" stroke="none"/><text x="9" y="15.6" font-size="9" font-weight="800" text-anchor="middle" fill="#4b4f57" stroke="none" font-family="system-ui">?</text>',
  contact: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.6a7 7 0 0 1 11.6 0"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.4a9.3 9.3 0 0 1 12.4 0M9.2 15.8a4.5 4.5 0 0 1 5.6 0"/><circle cx="12" cy="19" r="1.3" fill="currentColor" stroke="none"/>',
  captions: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10.5 10.2a2.3 2.3 0 1 0 0 3.6M17.5 10.2a2.3 2.3 0 1 0 0 3.6"/>',
};

const CALL_KEYS = [
  ["mute", "靜音"],
  ["keypad", "數字鍵盤"],
  ["speaker", "音訊"],
  ["add", "新增通話"],
  ["video", "FaceTime"],
  ["contact", "聯絡人"],
];

const VOICES = [
  ["mandarin", "國語"],
  ["taigi", "台語"],
  ["hakka", "客語"],
];

function svg(path) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

export function branchStage(session) {
  if (session.answered) return "ended";
  return session.interactionStage === "branch-ringing" ? "ringing" : "active";
}

// What the incoming-call screen shows: contacts show a name, everyone else a number.
function callerIdentity(question) {
  const number = question.callerNumber || "未顯示號碼";
  return {
    title: question.verifiedCaller ? question.caller || number : number,
    number,
    location: question.callerLocation || "",
  };
}

// Interactive in-call controls (local only; they never change the answer or the wallet).
export function createCallUi() {
  return { view: "keys", contactsMode: "browse", muted: false, speaker: false, digits: "", facetime: "idle", banner: "" };
}

// Fictional address book used by 聯絡人 / 新增通話.
export const PHONE_CONTACTS = [
  { id: "azhe", avatar: "哲", name: "阿哲", number: "0912-***-***", tag: "行動電話" },
  { id: "daughter", avatar: "美", name: "女兒 小美", number: "0935-***-***", tag: "行動電話" },
  { id: "son", avatar: "明", name: "兒子 阿明", number: "0921-***-***", tag: "行動電話" },
  { id: "165", avatar: "165", name: "165 反詐騙專線", number: "165", tag: "警政署" },
];

const KEYPAD = [
  ["1", ""], ["2", "ABC"], ["3", "DEF"],
  ["4", "GHI"], ["5", "JKL"], ["6", "MNO"],
  ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"],
  ["*", ""], ["0", "+"], ["#", ""],
];

// Banner text for tapping a contact, given the current caller.
export function contactBanner(contactId, question) {
  const contact = PHONE_CONTACTS.find((item) => item.id === contactId);
  if (!contact) return "";
  if (contact.id === "azhe")
    return question?.verifiedCaller
      ? "通訊錄裡的阿哲就是這通電話，號碼一樣。"
      : `通訊錄裡的阿哲是 ${contact.number}，和這通來電的號碼不一樣！`;
  return `練習中不會真的打給「${contact.name}」。要怎麼做，請在旁邊選。`;
}

function oldStatusBar() {
  return `<div class="iphone-statusbar" aria-hidden="true"><span class="iphone-carrier"><i>●●●●●</i>${svg(ICONS.wifi)}</span><time>09:41</time><span class="iphone-battery"><b></b></span></div>`;
}

function callKeys(callUi, dimmed) {
  const keys = CALL_KEYS.map(([icon, label]) => {
    const action = { mute: "phone-mute", keypad: "phone-keypad", speaker: "phone-speaker", add: "phone-add", video: "phone-facetime", contact: "phone-contacts" }[icon];
    const toggled = icon === "mute" ? callUi.muted : icon === "speaker" ? callUi.speaker : icon === "video" ? callUi.facetime === "requesting" : null;
    const pressed = toggled === null ? "" : ` aria-pressed="${toggled}"`;
    if (dimmed) return `<span class="iphone-key"><span>${svg(ICONS[icon])}</span>${label}</span>`;
    return `<button class="iphone-key${toggled ? " is-on" : ""}" type="button" data-scene-action="${action}"${pressed}><span>${svg(ICONS[icon])}</span>${label}</button>`;
  }).join("");
  return `<div class="iphone-keys${dimmed ? " is-dimmed" : ""}"${dimmed ? ' aria-hidden="true"' : ' role="group" aria-label="通話按鈕"'}>${keys}</div>`;
}

function keypadView() {
  return `<div class="iphone-keypad" role="group" aria-label="數字鍵盤">${KEYPAD.map(([digit, letters]) => `<button class="iphone-dial" type="button" data-scene-action="phone-digit-${digit === "*" ? "star" : digit === "#" ? "hash" : digit}" aria-label="${digit}"><strong>${digit}</strong>${letters ? `<small>${letters}</small>` : ""}</button>`).join("")}</div>`;
}

function contactsView(callUi) {
  const title = callUi.contactsMode === "add" ? "新增通話" : "聯絡人";
  const rows = PHONE_CONTACTS.map((contact) => `<li><button class="iphone-contact" type="button" data-scene-action="phone-contact-${contact.id}"><span class="iphone-contact-avatar" aria-hidden="true">${escapeHtml(contact.avatar)}</span><span><strong>${escapeHtml(contact.name)}</strong><small>${escapeHtml(contact.tag)} ${escapeHtml(contact.number)}</small></span></button></li>`).join("");
  return `<div class="iphone-contacts" role="group" aria-label="${title}"><div class="iphone-contacts-head"><button type="button" data-scene-action="phone-contacts-close">取消</button><strong>${title}</strong><span></span></div><div class="iphone-contacts-search" aria-hidden="true">🔍 搜尋</div><ul>${rows}</ul></div>`;
}

// The 即時字幕 switch lives on the phone screen; it is hidden on phone-sized screens, where captions are always on.
function captionToggle(captions) {
  return `<button class="iphone-caption-toggle${captions ? " is-on" : ""}" type="button" data-scene-action="toggle-captions" aria-pressed="${captions}">${svg(ICONS.captions)}<span>${captions ? "隱藏即時字幕" : "顯示即時字幕"}</span></button>`;
}

function phoneScreen(session, stage, declined, callUi, captions) {
  const question = session.qs[session.index];
  const caller = callerIdentity(question);
  if (stage === "ringing") {
    const hidden = caller.number === "未顯示號碼";
    const secondRing = !declined && session.declineCount === 1;
    const detail = declined
      ? [caller.location, "未接來電"].filter(Boolean).join(" · ")
      : [caller.location || (hidden ? "來電中…" : "行動電話"), secondRing ? "第 2 次來電" : ""].filter(Boolean).join(" · ");
    const bottom = declined
      ? `<p class="iphone-screen-note" role="status">對方馬上<br />又打來了…</p>`
      : `<div class="iphone-ring-actions" role="group" aria-label="手機上的接聽按鈕"><button class="iphone-round is-decline" type="button" data-scene-action="decline-branch-call"><span>${svg(ICONS.phone)}</span>拒絕</button><button class="iphone-round is-accept" type="button" data-scene-action="answer-branch-call"><span>${svg(ICONS.phone)}</span>接受</button></div>`;
    return `<div class="iphone-screen is-ringing${declined ? " is-declined" : ""}">${oldStatusBar()}<div class="iphone-caller"><strong>${escapeHtml(caller.title)}</strong><span>${escapeHtml(detail)}</span></div>${bottom}</div>`;
  }
  const ended = stage === "ended";
  if (ended && session.declinedCall)
    return `<div class="iphone-screen is-ringing is-missed">${oldStatusBar()}<div class="iphone-caller"><strong>${escapeHtml(caller.title)}</strong><span>未接來電 2 通</span></div><p class="iphone-screen-note is-safe">你已拒接兩次<br />對方沒機會開口</p></div>`;
  const view = ended ? "keys" : callUi.view;
  const callStart = Number.isFinite(session.callStartedAt) ? session.callStartedAt : Date.now();
  const status = ended
    ? `<span class="iphone-call-ended">通話結束</span>`
    : `<time data-call-clock data-call-start="${callStart}">00:00</time>`;
  const hangup = ended
    ? `<span class="iphone-hangup is-ended" aria-hidden="true">${svg(ICONS.phone)}</span>`
    : `<button class="iphone-hangup" type="button" data-scene-action="branch-hangup" aria-label="掛斷（請從選項選擇做法）">${svg(ICONS.phone)}</button>`;
  const banner = !ended && callUi.banner ? `<p class="iphone-banner" role="status">${escapeHtml(callUi.banner)}</p>` : "";
  if (view === "contacts")
    return `<div class="iphone-screen is-contacts">${oldStatusBar()}${contactsView(callUi)}${banner}</div>`;
  const subline = [caller.number, caller.location].filter(Boolean).join(" · ");
  const header = view === "keypad"
    ? `<div class="iphone-caller is-call is-keypad"><strong class="${callUi.digits ? "is-digits" : ""}">${escapeHtml(callUi.digits || question.caller || caller.number)}</strong>${status}</div>`
    : `<div class="iphone-caller is-call"><strong>${escapeHtml(question.caller || caller.number)}</strong><span>${escapeHtml(subline)}</span>${status}</div>`;
  const body = view === "keypad" ? keypadView() : `${ended ? "" : captionToggle(captions)}${callKeys(callUi, ended)}`;
  const footer = view === "keypad"
    ? `<div class="iphone-keypad-footer"><span></span>${hangup}<button class="iphone-text-button" type="button" data-scene-action="phone-keypad-hide">隱藏</button></div>`
    : hangup;
  return `<div class="iphone-screen is-${stage}${view === "keypad" ? " is-keypad" : ""}${question.verifiedCaller ? " is-verified" : ""}${callUi.muted && !ended ? " is-muted" : ""}">${oldStatusBar()}${header}${banner}${body}${footer}</div>`;
}

function oldIphone(screen) {
  return `<div class="old-iphone" role="group" aria-label="模擬手機畫面"><div class="old-iphone-top" aria-hidden="true"><i class="old-iphone-camera"></i><i class="old-iphone-speaker"></i></div><div class="old-iphone-glass">${screen}</div><div class="old-iphone-bottom" aria-hidden="true"><i class="old-iphone-home"></i></div></div>`;
}

// Three calls, one per question.
const BRANCH_QUESTION_COUNT = 3;

function panelHead(session) {
  return `<p class="call-panel-step">熟人來電借錢 · 第 ${session.index + 1} / ${BRANCH_QUESTION_COUNT} 題</p>${renderMoneyBar(session, "call-panel-money")}`;
}

function ringingPanel(session, declined) {
  const question = session.qs[session.index];
  if (declined)
    return `${panelHead(session)}<h1 class="call-panel-title">你按了拒絕</h1><p class="call-panel-lead" role="status">對方馬上又打來了，請等一下…</p>`;
  const caller = callerIdentity(question);
  if (session.declineCount === 1) {
    const who = caller.number === "未顯示號碼" ? "未顯示號碼" : `同一個號碼 ${escapeHtml(caller.number)} `;
    return `${panelHead(session)}<h1 class="call-panel-title">對方又打來了！</h1><p class="call-panel-lead">${who}又打來第 2 次。<br />你可以按「接受」聽聽看，也可以再按一次「拒絕」。</p><p class="call-panel-pointer" aria-hidden="true"><span class="call-panel-pointer-arrow">👈</span>接聽按鈕在手機上</p><button class="secondary call-panel-read" type="button" data-read data-idle-label="唸給我聽">唸給我聽</button>`;
  }
  const lead = question.verifiedCaller
    ? `是通訊錄裡的<strong>${escapeHtml(question.caller || "熟人")}</strong>打來的。<br />請按手機畫面上綠色的「接受」接聽。`
    : caller.number === "未顯示號碼"
      ? `來電<strong>沒有顯示號碼</strong>，不知道是誰打來的。<br />請按手機畫面上綠色的「接受」，聽聽對方說什麼。`
      : `來電號碼是 <strong>${escapeHtml(caller.number)}</strong>${caller.location ? `（${escapeHtml(caller.location)}）` : ""}，不在通訊錄裡。<br />請按手機畫面上綠色的「接受」，聽聽對方說什麼。`;
  return `${panelHead(session)}<h1 class="call-panel-title">有人打電話來了！</h1><p class="call-panel-lead">${lead}</p><p class="call-panel-pointer" aria-hidden="true"><span class="call-panel-pointer-arrow">👈</span>接聽按鈕在手機上</p><button class="secondary call-panel-read" type="button" data-read data-idle-label="唸給我聽">唸給我聽</button>`;
}

function activePanel(session, language) {
  const question = session.qs[session.index];
  const voices = VOICES.map(([value, label]) => `<button class="call-voice-button" type="button" data-scene-action="call-voice-${value}" aria-pressed="${language === value}">${label}</button>`).join("");
  const choices = question.options.map((option, index) => `<button class="call-choice" type="button" data-answer="${index}"><b aria-hidden="true">${index + 1}</b><span>${escapeHtml(option)}</span></button>`).join("");
  return `<div class="call-panel-captions">${panelHead(session)}<section class="call-panel-said" aria-label="即時字幕：對方說的話"><span class="call-panel-label">💬 即時字幕 · ${escapeHtml(question.caller || "對方")}說</span><p>${escapeHtml(question.text)}</p><div class="call-voice" role="group" aria-label="選擇用哪種話聽對方說"><span>用哪種話聽：</span>${voices}<button class="call-voice-button is-replay" type="button" data-scene-action="call-voice-replay">再聽一次</button></div></section></div><h2 class="call-panel-question" id="call-panel-question">你會怎麼做？</h2><p class="call-choice-hint" data-call-choice-hint hidden>要掛斷，也請從下面選一個做法。</p><div class="call-choices" role="group" aria-labelledby="call-panel-question">${choices}</div>`;
}

function endedPanel(session) {
  const question = session.qs[session.index];
  const nextLabel = session.randomPractice ? (session.index + 1 < session.qs.length ? "下一題" : "看練習結果") : session.nextId ? "下一題" : "看練習結果";
  const chosen = session.declinedCall ? "連續兩次按「拒絕」，不接陌生來電" : question.options[session.selectedAnswer] ?? "";
  const outcome = session.declinedCall ? "對方連開口的機會都沒有，詐騙就無從開始。不認識的號碼、未顯示號碼可以先不接；真的有急事的熟人，會用你認得的方式再聯絡你。" : question.branchResponses?.[session.selectedAnswer] ?? "";
  const verdict = session.correct
    ? `<span class="call-result-badge is-correct">✓ 答對了</span>`
    : `<span class="call-result-badge is-wrong">✗ 答錯了</span>`;
  const safe = `<section class="call-result-block is-safe"><h2>${session.declinedCall ? "如果接起來，安全的做法是" : "安全的做法"}</h2><p>${escapeHtml(question.options[question.answer])}</p></section>`;
  const why = session.correct
    ? `<section class="call-result-block"><h2>記住這個方法</h2><p>${escapeHtml(question.explain)}</p></section><details class="call-result-details"><summary>為什麼要小心？</summary><p>${escapeHtml(question.trap)}</p></details>`
    : `<section class="call-result-block is-why"><h2>為什麼錯</h2><p>${escapeHtml(question.explain)}</p></section>`;
  return `${panelHead(session)}${verdict}<section class="call-result-block is-choice"><h2>你的做法</h2><p>${escapeHtml(chosen)}</p></section><section class="call-result-block is-outcome"><h2>這樣做會怎樣</h2><p>${escapeHtml(outcome)}</p></section>${safe}${why}<div class="call-result-actions"><button class="primary" type="button" data-next>${nextLabel} <span aria-hidden="true">→</span></button><button class="secondary" type="button" data-read data-idle-label="唸解說給我聽">唸解說給我聽</button></div>`;
}

// "split": phone left, panel right. "centered": captions off during a call — phone in the middle, only choices beside it.
export function branchLayout(session, captions) {
  // Ringing and the call share one layout, so answering never moves the screen.
  return branchStage(session) !== "ended" && !captions ? "centered" : "split";
}

// Call simulation: old iPhone and a large-type panel with captions, choices or the result.
export function renderBranchStage(session, { declined = false, language = "mandarin", callUi = createCallUi(), captions = true } = {}) {
  const stage = branchStage(session);
  const layout = branchLayout(session, captions);
  const panel = stage === "ringing"
    ? ringingPanel(session, declined)
    : stage === "active"
      ? activePanel(session, language)
      : endedPanel(session);
  const wrong = stage === "ended" && session.correct === false ? " wrong-answer-explanation" : "";
  return `<section class="call-sim is-${stage}${layout === "centered" ? " captions-off" : ""}" data-layout="${layout}" data-stage-key="${session.index}:${stage}${declined ? ":declined" : ""}${session.declineCount === 1 ? ":again" : ""}" aria-label="電話來電模擬"><div class="call-sim-phone">${oldIphone(phoneScreen(session, stage, declined, callUi, captions))}<p class="call-sim-note">本機防詐演練：不會撥打或接通真實電話</p></div><div class="call-sim-panel${wrong}">${panel}</div></section>`;
}

// Text spoken by the "唸給我聽" buttons for each stage.
// What the caller says, in the chosen reading language (台語 uses Taiwanese wording when available).
export function branchCallSpeech(question, language = "mandarin") {
  const taigi = language === "taigi" ? taigiQuestions[question.id] : null;
  return taigi?.text ? markTaigi(taigi.text) : question.callerSpeech || question.text;
}

// Taiwanese version of the stage narration; null when this question has no Taiwanese wording yet.
function taigiStageSpeech(session, { declined }) {
  const question = session.qs[session.index];
  const taigi = taigiQuestions[question.id];
  if (!taigi) return null;
  const stage = branchStage(session);
  if (stage === "ringing") {
    if (declined) return taigiPhrases.declined;
    if (session.declineCount === 1) return taigiPhrases.again;
    if (question.verifiedCaller) return taigiPhrases.ringContact.replace("{name}", question.caller || "熟似人");
    const caller = callerIdentity(question);
    return caller.number === "未顯示號碼"
      ? taigiPhrases.ringHidden
      : taigiPhrases.ringNumber.replace("{number}", taigiDigits(caller.number));
  }
  const numbers = ["一", "二", "三", "四", "五"];
  if (stage === "active")
    return `${taigi.text}${taigiPhrases.ask}${taigi.options.map((option, index) => `${numbers[index]}，${option}`).join("")}`;
  const safe = taigi.options[question.answer];
  if (session.declinedCall) return `${taigiPhrases.declinedPass}${safe}`;
  const outcome = taigi.branchResponses[session.selectedAnswer] ?? "";
  return `${session.correct ? taigiPhrases.correct : taigiPhrases.wrong}${outcome}${taigiPhrases.safe}${safe}${taigi.explain}`;
}

export function branchStageSpeech(session, { declined = false, language = "mandarin" } = {}) {
  if (language === "taigi") {
    const taigi = taigiStageSpeech(session, { declined });
    if (taigi) return markTaigi(taigi);
  }
  const question = session.qs[session.index];
  const stage = branchStage(session);
  if (stage === "ringing") {
    if (declined) return "你按了拒絕。對方馬上又打來了，請等一下。";
    const caller = callerIdentity(question);
    if (session.declineCount === 1) return "對方又打來第二次了。你可以按接受聽聽看，也可以再按一次拒絕。";
    if (question.verifiedCaller) return `${question.caller || "熟人"}打電話來了，是通訊錄裡的人。請按手機上綠色的接受接聽。`;
    return caller.number === "未顯示號碼"
      ? "有人打電話來了！沒有顯示號碼。請按手機上綠色的接受，聽聽對方說什麼。"
      : `有人打電話來了！號碼是${caller.number}${caller.location ? `，${caller.location}` : ""}，不在通訊錄裡。請按手機上綠色的接受，聽聽對方說什麼。`;
  }
  if (stage === "active")
    return `${question.callerSpeech || question.text}。你會怎麼做？${question.options.map((option, index) => `${index + 1}，${option}`).join("。")}`;
  if (session.declinedCall)
    return `答對了！你連續拒接兩次陌生來電。對方連開口的機會都沒有，詐騙就無從開始。不認識的號碼、未顯示號碼可以先不接；真的有急事的熟人，會用你認得的方式再聯絡你。如果接起來，安全的做法是：${question.options[question.answer]}。`;
  const outcome = question.branchResponses?.[session.selectedAnswer] ?? "";
  return `${session.correct ? "答對了！" : "答錯了。"}${outcome}安全的做法是：${question.options[question.answer]}。${question.explain}`;
}

export function renderCorrectAnswerModal(session) {
  const money = Number.isInteger(session.money) ? session.money : STARTING_MONEY;
  return `<div class="bankrupt-overlay correct-answer-overlay" data-correct-answer-modal role="dialog" aria-modal="true" aria-labelledby="correct-answer-title"><section class="bankrupt-dialog correct-answer-dialog"><p class="bankrupt-kicker">錢包提醒</p><span class="correct-answer-icon" aria-hidden="true">✓</span><h2 id="correct-answer-title">答對了！你的錢保住了</h2><p class="correct-answer-money">🪙 我的金錢 <strong>NT$${money}</strong></p><button class="primary" type="button" data-scene-action="dismiss-correct-modal">知道了，查看解析</button></section></div>`;
}

// Phone-call practice pictures: wrong answer = 我上鉤了, bankrupt = looping GIF made from full.mp4.
export const PHONE_CALL_WRONG_IMAGE = {
  src: "assets/hooked-meme.jpg",
  alt: "海綿寶寶看著身後的魚鉤，字幕寫著：你看看我，我上鉤了",
};
export const PHONE_CALL_BANKRUPT_IMAGE = {
  src: "assets/bankrupt-full.gif",
  alt: "橘白貓慢慢倒在地上，字幕寫著：常常因為貧窮而感到虛弱",
};

export function renderBankruptcyModal({ src = "assets/bankrupt-meme.png", alt = "海綿寶寶和派大星，字幕寫著：我破產了" } = {}) {
  return `<div class="bankrupt-overlay" data-bankrupt-modal role="dialog" aria-modal="true" aria-labelledby="bankrupt-title"><section class="bankrupt-dialog"><p class="bankrupt-kicker">錢包提醒</p><h2 id="bankrupt-title">你的現金被騙光了！！</h2><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" /><button class="primary" type="button" data-bankrupt-dismiss>知道了，返回大廳</button></section></div>`;
}

export function renderWrongAnswerModal(loss = WRONG_ANSWER_PENALTY, { title = "你的錢被騙走了", src = "assets/wrong-answer-meme.png", alt = "派大星拿鈔票給魚，字幕寫著：拿去，我的錢給你" } = {}) {
  const safeLoss = Number.isInteger(loss) && loss >= 0 ? loss : WRONG_ANSWER_PENALTY;
  return `<div class="bankrupt-overlay wrong-answer-overlay" data-wrong-answer-modal role="dialog" aria-modal="true" aria-labelledby="wrong-answer-title"><section class="bankrupt-dialog wrong-answer-dialog"><p class="bankrupt-kicker">錢包提醒</p><h2 id="wrong-answer-title">${escapeHtml(title)}</h2><div class="wrong-answer-image-row"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" /><span class="money-flight" data-money-flight aria-hidden="true">💸 −NT$${safeLoss}</span></div><button class="primary" type="button" data-wrong-answer-dismiss>知道了，查看解析</button></section></div>`;
}
