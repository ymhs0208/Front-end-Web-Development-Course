import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { activeLineQuestionIds, bank } from "../dist/js/data/questions.js";
import { STARTING_MONEY, WALLET_VERSION, applyWrongAnswerPenalty } from "../dist/js/core/money.js";
import { taigiDigits, taigiQuestions } from "../dist/js/data/taigi-speech.js";
import { TAIGI_READY, taigiNumber, toTaigiText } from "../dist/js/features/taigi-text.js";
import { restoreSession, saveSession, validateDraft } from "../dist/js/core/session.js";
import {
  renderBankruptcyModal,
  PHONE_CALL_BANKRUPT_IMAGE,
  PHONE_CALL_WRONG_IMAGE,
  PHONE_CONTACTS,
  branchStageSpeech,
  contactBanner,
  createCallUi,
  branchCallSpeech,
  branchLayout,
  renderBranchStage,
  renderCorrectAnswerModal,
  renderMoneyBar,
  renderWrongAnswerModal,
} from "../dist/js/features/branch-chat.js";
import { isSafeRefusalMessage, renderJobBlockResult, renderJobOfferStage, renderLineChatQuestion, renderSupportCallResult, renderSupportCallStage } from "../dist/js/features/line-chat.js";
import { focusText, renderFocusExercise } from "../dist/js/features/focus-reader.js";
import { createExerciseController } from "../dist/js/features/exercise.js";
import { getState, updateSettings } from "../dist/js/core/store.js";

const branchStart = {
  ids: ["l4"],
  index: 0,
  score: 0,
  answered: false,
  complete: false,
  branchFlow: true,
  branchPath: [],
  nextId: null,
};

test("branch wallets start at 1,000 and restore balances without losing past deductions", () => {
  assert.equal(validateDraft(branchStart, bank)?.money, 1000);
  assert.equal(validateDraft({ ...branchStart, money: 200 }, bank)?.money, 900);
  assert.equal(validateDraft({ ...branchStart, money: 200, walletVersion: WALLET_VERSION }, bank)?.money, 200);
  assert.equal(validateDraft({ ...branchStart, money: 0 }, bank)?.money, 0);
  assert.equal(validateDraft({ ...branchStart, money: -1 }, bank), null);
  assert.equal(validateDraft({ ...branchStart, money: 1001 }, bank), null);
});

test("regular sessions with questions 1, 5, and 9 start with a restorable wallet", () => {
  const ids = [...activeLineQuestionIds];
  const regularDraft = {
    ids,
    index: 0,
    score: 0,
    answered: false,
    complete: false,
    branchFlow: false,
  };
  assert.equal(ids.length, 3);
  assert.equal(validateDraft(regularDraft, bank)?.money, 1000);
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
  });
  try {
    const bankruptSession = validateDraft({ ...regularDraft, money: 0 }, bank);
    assert.equal(bankruptSession.money, 0);
    saveSession(bankruptSession);
    const restored = restoreSession(bank);
    assert.equal(restored.money, 0);
    assert.equal(restored.qs.length, 3);
    const composing = validateDraft(
      { ...regularDraft, interactionStage: "compose", sentMessage: "不了謝謝" },
      bank,
    );
    saveSession(composing);
    const restoredComposer = restoreSession(bank);
    assert.equal(restoredComposer.interactionStage, "compose");
    assert.equal(restoredComposer.sentMessage, "不了謝謝");
    for (const interactionStage of ["screen-share", "hangup", "call-incoming", "call-active", "call-followup", "call-ended", "call-declined", "call-followup-declined", "job-contact", "job-payment", "job-payment-warning", "job-block-ready", "job-menu", "job-blocked"]) {
      saveSession({ ...composing, interactionStage });
      assert.equal(restoreSession(bank).interactionStage, interactionStage);
    }
    const q9Muted = validateDraft({
      ...regularDraft,
      ids: ["line-scam-9"],
      interactionStage: "job-contact",
      jobNotificationsMuted: true,
      jobReplyMessageCount: 1,
      jobReminderMessageCount: 1,
    }, bank);
    saveSession(q9Muted);
    const restoredQ9Muted = restoreSession(bank);
    assert.equal(restoredQ9Muted.jobNotificationsMuted, true);
    assert.equal(restoredQ9Muted.jobReplyMessageCount, 1);
    assert.equal(restoredQ9Muted.jobReminderMessageCount, 1);
    assert.equal(validateDraft({ ...regularDraft, interactionStage: "job-refusal" }, bank)?.interactionStage, "job-block-ready");
  } finally {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else delete globalThis.sessionStorage;
  }
  assert.equal(validateDraft({ ...regularDraft, money: -1 }, bank), null);
});

test("each wrong branch answer deducts 100 without taking the balance below zero", () => {
  assert.deepEqual(applyWrongAnswerPenalty(400), {
    money: 300,
    loss: 100,
    reachedZero: false,
  });
  assert.deepEqual(applyWrongAnswerPenalty(100), {
    money: 0,
    loss: 100,
    reachedZero: true,
  });
  assert.deepEqual(applyWrongAnswerPenalty(0), {
    money: 0,
    loss: 0,
    reachedZero: false,
  });
});

test("saved money and both prompt states survive a session restore", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
  });
  try {
    const initial = validateDraft({
      ...branchStart,
      money: 0,
      wrongAnswerAcknowledged: true,
      wrongActionPending: true,
      wrongActionReason: "不應選擇錯誤操作。",
      bankruptAcknowledged: false,
    }, bank);
    saveSession(initial);
    const restored = restoreSession(bank);
    assert.equal(restored.money, 0);
    assert.equal(restored.wrongAnswerAcknowledged, true);
    assert.equal(restored.wrongActionPending, true);
    assert.equal(restored.wrongActionReason, "不應選擇錯誤操作。");
    assert.equal(restored.bankruptAcknowledged, false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else delete globalThis.sessionStorage;
  }
});

test("the familiar-caller branch rings on an old iPhone and you answer on the phone itself", () => {
  const question = bank.find((item) => item.id === "l4");
  const session = { qs: [question], index: 0, branchPath: [], branchFlow: true, answered: false, money: 400, interactionStage: "branch-ringing" };
  const html = renderBranchStage(session);
  assert.match(html, /class="call-sim is-ringing"/);
  assert.match(html, /class="old-iphone"/);
  assert.match(html, /old-iphone-home/);
  assert.match(html, /iphone-screen is-ringing/);
  assert.match(html, /<strong>0933 587 487<\/strong><span>行動電話<\/span>/);
  assert.match(html, /不在通訊錄裡/);
  assert.equal((html.match(/data-scene-action="answer-branch-call"/g) ?? []).length, 1, "accept only on the phone");
  assert.equal((html.match(/data-scene-action="decline-branch-call"/g) ?? []).length, 1, "decline only on the phone");
  assert.match(html, /class="iphone-round is-accept"/);
  assert.doesNotMatch(html, /call-big-button/);
  assert.match(html, /接聽按鈕在手機上/);
  assert.match(html, /有人打電話來了/);
  assert.match(html, /NT\$400/);
  assert.match(html, /NT\$100/);
  assert.doesNotMatch(html, /LINE/);
  const redial = renderBranchStage(session, { declined: true });
  assert.match(redial, /對方馬上又打來了/);
  assert.doesNotMatch(redial, /data-scene-action="(answer|decline)-branch-call"/);
  assert.match(branchStageSpeech(session), /請按手機上綠色的接受/);
});

test("during the call the phone shows the call keys while the panel shows subtitles, voices and choices", () => {
  const question = bank.find((item) => item.id === "l4");
  const session = { qs: [question], index: 0, branchPath: [], branchFlow: true, answered: false, money: 300, callStartedAt: 1, interactionStage: "chat" };
  const html = renderBranchStage(session, { language: "taigi" });
  assert.match(html, /class="call-sim is-active"/);
  assert.match(html, /data-scene-action="phone-tools" aria-expanded="false"/);
  const expanded = renderBranchStage(session, { callUi: { ...createCallUi(), toolsOpen: true } });
  assert.match(expanded, /data-scene-action="phone-tools" aria-expanded="true"/);
  assert.match(html, /data-call-clock/);
  for (const label of ["靜音", "數字鍵盤", "音訊", "新增通話", "FaceTime", "聯絡人"]) assert.match(html, new RegExp(label));
  assert.match(html, /data-scene-action="branch-hangup"/);
  assert.ok(html.includes(question.text), "caller words are shown in the panel");
  assert.match(html, /data-scene-action="call-voice-mandarin" aria-pressed="false">國語/);
  assert.match(html, /data-scene-action="call-voice-taigi" aria-pressed="true">台語/);
  assert.match(html, /data-scene-action="call-voice-hakka" aria-pressed="false">客語/);
  assert.match(html, /data-scene-action="call-voice-replay"/);
  assert.equal((html.match(/data-answer=/g) ?? []).length, 3);
  for (const option of question.options) assert.ok(html.includes(option), "full option text is shown");
  assert.match(html, /NT\$300/);
  assert.doesNotMatch(html, /LINE/);
  assert.match(branchStageSpeech(session), /你會怎麼做？1，/);
});

test("the in-call buttons are clickable: toggles, keypad, contacts and banners", () => {
  const question = bank.find((item) => item.id === "l4");
  const session = { qs: [question], index: 0, branchPath: [], branchFlow: true, answered: false, money: 400, callStartedAt: 1, interactionStage: "chat" };
  const keys = renderBranchStage(session, { callUi: { ...createCallUi(), muted: true, banner: "已靜音：對方聽不到你" } });
  for (const action of ["phone-mute", "phone-keypad", "phone-speaker", "phone-add", "phone-facetime", "phone-contacts"])
    assert.match(keys, new RegExp(`<button class="iphone-key[^"]*" type="button" data-scene-action="${action}"`));
  assert.match(keys, /class="iphone-key is-on" type="button" data-scene-action="phone-mute" aria-pressed="true"/);
  assert.match(keys, /class="iphone-banner" role="status">已靜音：對方聽不到你/);
  assert.match(keys, /is-muted/);

  const keypad = renderBranchStage(session, { callUi: { ...createCallUi(), view: "keypad", digits: "165" } });
  assert.equal((keypad.match(/data-scene-action="phone-digit-/g) ?? []).length, 12);
  assert.match(keypad, /data-scene-action="phone-digit-star"/);
  assert.match(keypad, /data-scene-action="phone-digit-hash"/);
  assert.match(keypad, /class="is-digits">165</);
  assert.match(keypad, /data-scene-action="phone-keypad-hide">隱藏/);
  assert.match(keypad, /data-scene-action="branch-hangup"/);

  const contacts = renderBranchStage(session, { callUi: { ...createCallUi(), view: "contacts", contactsMode: "add" } });
  assert.match(contacts, /<strong>新增通話<\/strong>/);
  assert.match(contacts, /data-scene-action="phone-contacts-close">取消/);
  for (const contact of PHONE_CONTACTS) assert.match(contacts, new RegExp(`data-scene-action="phone-contact-${contact.id}"`));
  assert.match(contactBanner("huahua", question), /0912-\*\*\*-\*\*\*，和這通來電的號碼不一樣/);
  assert.match(contactBanner("huahua", { verifiedCaller: true }), /號碼一樣/);
  assert.match(contactBanner("165", question), /請在旁邊選擇做法/);

  const ended = renderBranchStage({ ...session, answered: true, correct: true, selectedAnswer: 2 }, { callUi: { ...createCallUi(), view: "keypad" } });
  assert.doesNotMatch(ended, /data-scene-action="phone-/, "no phone controls after the call ends");
});

test("each of the three questions rings from its own number", () => {
  const byId = Object.fromEntries(bank.filter((item) => item.branchScenario).map((item) => [item.id, item]));
  const ring = (question) => renderBranchStage({ qs: [question], index: 0, branchPath: [], branchFlow: true, answered: false, money: 400, interactionStage: "branch-ringing" });
  assert.match(ring(byId.l5), /<strong>02 6609 4984<\/strong><span>臺北<\/span>/);
  assert.match(ring(byId.l6), /<strong>未顯示號碼<\/strong>/);
  assert.match(ring(byId.l6), /沒有顯示號碼/);
  assert.match(ring(byId.l4), /熟人來電借錢 · 第 1 \/ 3 題/);
  assert.match(ring({ ...byId.l4, verifiedCaller: true, caller: "花花" }), /<strong>花花<\/strong>/, "a saved contact shows the name");
});

test("the 即時字幕 switch hides captions and centres the phone; correct answers get a pop-up", () => {
  const question = bank.find((item) => item.id === "l4");
  const session = { qs: [question], index: 0, branchPath: [], branchFlow: true, answered: false, money: 400, callStartedAt: 1, interactionStage: "chat" };
  const on = renderBranchStage(session, { captions: true });
  assert.match(on, /data-layout="split"/);
  assert.match(on, /data-scene-action="toggle-captions" aria-pressed="true"><svg[^>]*>.*?<\/svg><span>隱藏即時字幕/);
  assert.match(on, /class="call-panel-captions"/);
  const off = renderBranchStage(session, { captions: false });
  assert.match(off, /class="call-sim is-active captions-off" data-layout="centered"/);
  assert.match(off, /顯示即時字幕/);
  assert.equal((off.match(/data-answer=/g) ?? []).length, 3, "choices stay available");
  assert.equal(branchLayout(session, false), "centered");
  assert.equal(branchLayout({ ...session, interactionStage: "branch-ringing" }, false), "centered", "ringing and the call share a layout, so answering does not move the screen");
  assert.equal(branchLayout({ ...session, answered: true }, false), "split", "results keep the split layout");
  const correct = renderCorrectAnswerModal({ money: 300 });
  assert.match(correct, /答對了！我的錢包保住了/);
  assert.match(correct, /NT\$300/);
  assert.match(correct, /data-scene-action="dismiss-correct-modal"/);
  assert.match(renderWrongAnswerModal(100, { title: "答錯了！你的錢被騙走了" }), /答錯了！你的錢被騙走了/);
});

test("wrong-answer pop-ups keep their original pictures; the phone call keeps its looping GIF for bankruptcy", () => {
  assert.equal(STARTING_MONEY, 1000);
  let money = STARTING_MONEY;
  let last;
  for (let i = 0; i < 3; i++) {
    last = applyWrongAnswerPenalty(money);
    money = last.money;
  }
  assert.equal(money, 700, "three wrong answers each deduct 100");
  assert.equal(last.reachedZero, false);
  assert.equal(applyWrongAnswerPenalty(100).reachedZero, true);
  const phone = renderBankruptcyModal(PHONE_CALL_BANKRUPT_IMAGE);
  assert.match(phone, /我的錢包用完了/);
  assert.match(phone, /src="assets\/bankrupt-full\.gif"/);
  assert.match(phone, /常常因為貧窮而感到虛弱/);
  const wrong = renderWrongAnswerModal(100, { title: "答錯了！你的錢被騙走了", ...PHONE_CALL_WRONG_IMAGE });
  assert.match(wrong, /src="assets\/hooked-meme\.jpg"/);
  assert.match(wrong, /我上鉤了/);
  assert.doesNotMatch(wrong, /poster-165/, "the 165 poster is on the explanation page, not in the pop-up");
  assert.match(renderWrongAnswerModal(100), /src="assets\/wrong-answer-meme\.png"/, "other topics keep the Patrick picture");
  assert.match(phone, /data-bankrupt-dismiss>返回首頁/);
  assert.match(renderBankruptcyModal(), /src="assets\/bankrupt-meme\.png"/, "other topics keep their picture");
});

test("after one decline the caller rings again and that second call must be answered", () => {
  const calls = ["l4", "l5", "l6"].map((id) => bank.find((item) => item.id === id));
  const ringing = { qs: calls, index: 2, branchPath: [], branchFlow: true, answered: false, money: 300, interactionStage: "branch-ringing" };
  const first = renderBranchStage({ ...ringing, declineCount: 0 });
  assert.match(first, /data-scene-action="decline-branch-call"/);
  const again = renderBranchStage({ ...ringing, declineCount: 1 });
  assert.match(again, /對方又打來了！/);
  assert.match(again, /未顯示號碼又打來第 2 次/);
  assert.match(again, /這次請按綠色的「接受」接起來/);
  assert.doesNotMatch(again, /data-scene-action="decline-branch-call"/, "no decline button on the second ring");
  assert.match(again, /data-scene-action="answer-branch-call"/);
  assert.match(again, /這通請接起來/);
  assert.match(again, /來電中… · 第 2 次來電/);
  assert.match(again, /data-stage-key="2:ringing:again"/);
  assert.match(branchStageSpeech({ ...ringing, declineCount: 1 }), /這次請按手機上綠色的接受/);
  assert.doesNotMatch(branchStageSpeech({ ...ringing, declineCount: 1 }), /再按一次拒絕/);
});

test("台語 reading uses Taiwanese wording and reads phone numbers digit by digit", () => {
  const calls = ["l4", "l5", "l6"].map((id) => bank.find((item) => item.id === id));
  for (const question of calls) {
    const taigi = taigiQuestions[question.id];
    assert.ok(taigi, `${question.id} has Taiwanese wording`);
    assert.equal(taigi.options.length, question.options.length);
    assert.equal(taigi.branchResponses.length, question.branchResponses.length);
    assert.doesNotMatch(Object.values(taigi).flat().join(""), /不要|是誰|給我|AI|[0-9]{3}/, "no Mandarin-only words or raw digits");
  }
  assert.equal(taigiDigits("0933 587 487"), "空九三三，五八七，四八七");
  assert.equal(taigiDigits("02 6609 4984"), "空二，六六空九，四九八四");
  const base = { qs: calls, branchPath: [], branchFlow: true, money: 300 };
  const ring = branchStageSpeech({ ...base, index: 0, answered: false, interactionStage: "branch-ringing" }, { language: "taigi" });
  assert.match(ring, /號碼是空九三三，五八七，四八七/);
  assert.match(ring, /揤/);
  const call = branchStageSpeech({ ...base, index: 0, answered: false, interactionStage: "chat" }, { language: "taigi" });
  assert.match(call, /你會按怎做？一，/);
  assert.match(branchCallSpeech(calls[0], "taigi"), /你臆看覓我是啥人/);
  assert.match(branchCallSpeech(calls[0], "mandarin"), /猜猜我是誰/, "Mandarin keeps the original text");
  assert.match(branchCallSpeech(calls[0], "hakka"), /猜猜我是誰/, "Hakka keeps the original text");
  assert.match(branchStageSpeech({ ...base, index: 0, answered: true, correct: false, selectedAnswer: 0, interactionStage: "chat" }, { language: "taigi" }), /^\u2063?答毋著。/);
  assert.match(branchStageSpeech({ ...base, index: 0, answered: false, interactionStage: "branch-ringing" }), /^有人打電話來了！/, "Mandarin narration unchanged");
});

test("all 台語 speech is rewritten from Mandarin into Taiwanese wording before it is sent", () => {
  assert.equal(
    toTaigiText("陌生人請你幫忙寵物投票。你會怎麼做？1，立刻點擊連結並輸入手機號碼與簡訊驗證碼，幫對方完成投票。"),
    "生份人請你鬥相共替寵物投票。你會按怎做？一，隨揤連結，閣輸入手機號碼佮簡訊驗證碼，替對方投票。",
  );
  assert.equal(toTaigiText("答錯扣了新台幣100元，目前還有新台幣300元。"), "答毋著，扣新台幣一百箍，這馬猶有新台幣三百箍。");
  assert.equal(toTaigiText("找到 2 / 5"), "揣著兩个，攏總五个");
  assert.equal(toTaigiText("收到第 2 通 LINE 官方客服的模擬視訊來電。"), "收著第二通 LINE 官方客服的模擬視訊電話。");
  assert.equal(toTaigiText("有疑問，打 165。"), "有疑問，敲一六五。");
  assert.equal(toTaigiText("假購物網站找碴練習。"), "假購物網站揣毛病的練習。");
  assert.match(toTaigiText("不要告訴別人，沒有人知道。"), /^毋通/, "fallback word rules for text outside the dictionary");
  assert.equal(toTaigiText("怎麼辦？請按按鈕。"), "按怎？請揤鈕仔。", "word rules apply in one pass (按怎 is not turned into 揤怎)");
  assert.equal(taigiNumber(990), "九百九十");
  assert.equal(taigiNumber(1000), "一千");
  assert.equal(taigiNumber(200), "兩百", "2 before 百 is 兩 in Taiwanese");
  assert.equal(taigiNumber(22), "二十二");
  assert.equal(toTaigiText("已過 2 / 3 關"), "已經過兩關，攏總三關");
  assert.equal(taigiNumber(2, { beforeClassifier: true }), "兩");
  assert.equal(toTaigiText(`${TAIGI_READY}阮老爸個人的代誌`), "阮老爸個人的代誌", "Taiwanese text from the phone practice is sent unchanged");
  const call = bank.find((item) => item.id === "l4");
  assert.ok(branchCallSpeech(call, "taigi").startsWith(TAIGI_READY), "phone practice marks its Taiwanese text");
});

test("after answering, the phone shows the call ended and the panel explains the result", () => {
  const question = bank.find((item) => item.id === "l4");
  const base = { qs: [question], index: 0, branchPath: [], branchFlow: true, answered: true, money: 300, interactionStage: "chat" };
  const wrong = renderBranchStage({ ...base, correct: false, selectedAnswer: 0, nextId: "l5" });
  assert.match(wrong, /class="call-sim is-ended"/);
  assert.match(wrong, /通話結束/);
  assert.match(wrong, /class="call-log"/);
  assert.doesNotMatch(wrong, /iphone-key|phone-tools/);
  assert.match(wrong, /call-sim-panel wrong-answer-explanation/);
  assert.match(wrong, /answer-verdict-mark" aria-hidden="true">×<\/span><span>答錯了，再想一想<\/span>/);
  assert.ok(wrong.includes(question.branchResponses[0]));
  assert.match(wrong, /先掛斷，用通訊錄裡原本的號碼回撥。/);
  assert.ok(wrong.indexOf("安全的做法") < wrong.indexOf("data-next"));
  assert.ok(wrong.indexOf("data-next") < wrong.indexOf("<details"));
  assert.match(wrong, /data-next>下一題/);
  const right = renderBranchStage({ ...base, correct: true, selectedAnswer: 2, nextId: null });
  assert.match(right, /answer-success-badge.*<span>答對了<\/span>/);
  assert.doesNotMatch(right, /wrong-answer-explanation/);
  assert.match(right, /data-next>看練習結果/);
  assert.match(right, /data-read/);
});

test("only LINE questions 1, 5, and 9 are active; question 9 uses chat actions instead of answer cards", () => {
  const questions = bank.filter((question) => activeLineQuestionIds.includes(question.id));
  assert.equal(questions.length, 3);
  for (const [index, question] of questions.entries()) {
    const html = renderLineChatQuestion(question, { index, qs: questions });
    assert.equal(question.segments.length, question.id === "line-scam-1" ? 1 : 2);
    assert.equal(question.segments.map((segment) => segment.text).join(""), question.text);
    assert.match(html, /line-chat-message-avatar/);
    assert.doesNotMatch(html, /line-chat-safety-note|line-chat-segment-label|分段呈現|先看情境/);
    if (question.interaction === "support-call") {
      assert.doesNotMatch(html, /support-call-screen is-incoming/);
      assert.doesNotMatch(html, /data-scene-action="answer-call"|data-scene-action="decline-call"/);
      assert.match(html, /line-chat-device/);
      assert.equal(html.includes(question.text), true);
      assert.equal((html.match(/class="line-chat-incoming line-chat-segment[^"]*"/g) ?? []).length, 1);
    } else {
      assert.match(html, /line-chat-device/);
      assert.match(html, /line-chat-conversation/);
      assert.equal(
        (html.match(/class="line-chat-incoming line-chat-segment[^"]*"/g) ?? []).length,
        question.interaction === "job-offer" ? 1 : question.segments.length,
      );
    }
    if (question.interaction === "support-call") {
      assert.equal((html.match(/class="line-chat-reply"/g) ?? []).length, 0);
    } else if (question.interaction === "job-offer") {
      assert.equal((html.match(/class="line-chat-reply"/g) ?? []).length, 0);
      assert.match(html, /data-scene-action="join-job-chat"/);
      assert.doesNotMatch(html, /data-answer=/);
    } else if (question.interaction === "vote-link") {
      assert.equal((html.match(/class="line-chat-reply"/g) ?? []).length, 0);
      assert.doesNotMatch(html, /你會怎麼回覆|data-answer=|line-chat-reply-divider/);
      assert.match(html, /data-chat-compose/);
      assert.match(html, /data-chat-reply="accept"/);
      assert.match(html, /data-chat-reply="refuse"/);
      assert.match(html, /唸出聊天訊息給我聽/);
    } else {
      assert.equal((html.match(/class="line-chat-reply"/g) ?? []).length, 3);
    }
    if (question.interaction === "support-call") {
      assert.doesNotMatch(html, /line-chat-composer/);
      assert.doesNotMatch(html, /line-chat-read|唸出來電內容/);
    } else {
      assert.match(html, /line-chat-composer/);
      assert.match(html, question.interaction === "job-offer" ? /唸出聊天情境和操作提示/ : question.interaction === "vote-link" ? /唸出聊天訊息給我聽/ : /唸出訊息和回覆選項/);
    }
    assert.doesNotMatch(html, /line-question-actions/);
    assert.doesNotMatch(html, /line-chat-call-badge|可疑來電|求職風險|徵才貼文|詐騙情境：|高薪求職詐騙模擬/);
    if (question.interaction !== "support-call")
      assert.match(html, /<span class="line-scenario-kicker">模擬情境<\/span>/);
  }
});

test("question 1 offers two equal accept/refuse buttons with nothing preselected", () => {
  const question = bank.find((item) => item.id === "line-scam-1");
  const qs = [question];
  const initial = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "chat" });
  assert.match(initial, /data-scene-action="open-fake-site"/);
  assert.match(initial, /pet-vote-gift\.example/);
  assert.match(initial, /data-chat-compose/);
  assert.match(initial, /<button class="line-chat-choice-button" type="button" data-chat-reply="accept">接受<\/button>/);
  assert.match(initial, /<button class="line-chat-choice-button" type="button" data-chat-reply="refuse">拒絕<\/button>/);
  assert.doesNotMatch(initial, /<select|<option|selected|aria-pressed="true"/);
  assert.match(initial, /要幫他投票嗎？/);
  assert.match(initial, /line-chat-message-avatar/);
  assert.doesNotMatch(initial, /line-chat-safety-note|line-chat-segment-label|先看情境/);
  assert.doesNotMatch(initial, /你會怎麼回覆|data-answer=|line-chat-reply-divider|href="https?:|type="text"/);

  const exchange = renderLineChatQuestion(question, { index: 0, qs }, {
    messages: [
      { direction: "outgoing", text: "不好意思，我不認識你，不會幫忙投票，也不會點連結。" },
    ],
  });
  assert.match(exchange, /我不認識你，不會幫忙投票，也不會點連結/);
});

test("question 1 recognizes the requested refusal phrases and common punctuation/spacing variants", () => {
  for (const message of [
    "不可能",
    "絕不匯款",
    "不要再騙了",
    "我不信這套",
    "不需要",
    "不感興趣",
    "不要打來",
    "不認識你",
    "不會給個資",
    "不點不明連結",
    "不操作ATM",
    "不配合調查",
    "不怕你威脅",
    "不吃你這套",
    "不用",
    "不要",
    "不必",
    "沒興趣",
    "拒絕",
    "不",
    "沒",
    "不　需、要！",
    "我 不會，給 個資！",
    "不 點 不 明 連結",
    "不操作ＡＴＭ。",
    "我不提供手機號碼和簡訊驗證碼，謝謝",
    "我不想把驗證碼給你",
    "我不點這個連結",
    "不要輸入個人資料",
    "不了謝謝",
  ]) assert.equal(isSafeRefusalMessage(message), true, message);
  for (const message of [
    "不錯",
    "沒問題",
    "不錯，我可以提供手機號碼",
    "不錯，我有手機",
    "我可以提供手機號碼",
    "這個連結是真的嗎？",
    "驗證碼是多少？",
    "   ",
  ]) assert.equal(isSafeRefusalMessage(message), false, message);
});

test("question 1 controller handles accept/refuse replies after one second, keeps the fake link local, and retains large-text results", async (t) => {
  const globalNames = ["window", "document", "location", "sessionStorage", "localStorage", "CustomEvent", "NodeFilter"];
  const descriptors = Object.fromEntries(globalNames.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const previousSettings = getState().settings;
  const sessionValues = new Map();
  const localValues = new Map();
  const timers = new Map();
  let nextTimerId = 0;
  let onResize;
  let renderCount = 0;
  let markup = "";
  const quizBody = {
    get innerHTML() { return markup; },
    set innerHTML(value) { markup = value; renderCount++; },
  };
  const input = { value: "", focus() {} };
  const conversation = { scrollTop: 0, scrollHeight: 100 };
  const main = { focus() {} };
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => sessionValues.get(key) ?? null,
      setItem: (key, value) => sessionValues.set(key, String(value)),
      removeItem: (key) => sessionValues.delete(key),
    },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => localValues.get(key) ?? null,
      setItem: (key, value) => localValues.set(key, String(value)),
    },
  });
  Object.defineProperty(globalThis, "location", { configurable: true, value: { hash: "" } });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      title: "",
      body: { classList: { toggle() {}, remove() {} } },
      querySelectorAll: () => [],
      querySelector: (selector) => selector === "#quizBody" ? quizBody
        : selector === "#quizBody .wallet-reminder-overlay" && markup.includes("wallet-reminder-overlay") ? {}
        : selector === "[data-chat-reply]" ? input
          : selector === ".line-chat-conversation" ? conversation
            : selector === "#main" ? main : null,
    },
  });
  Object.defineProperty(globalThis, "CustomEvent", {
    configurable: true,
    value: class CustomEvent {
      constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
    },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: 390,
      innerHeight: 844,
      visualViewport: null,
      addEventListener(type, callback) { if (type === "resize") onResize = callback; },
      setTimeout: (callback, delay) => {
        const id = ++nextTimerId;
        timers.set(id, { callback, delay });
        return id;
      },
      clearTimeout: (id) => timers.delete(id),
      setInterval: () => 1,
      clearInterval() {},
      dispatchEvent() {},
      scrollTo() {},
    },
  });

  try {
    updateSettings({ fontLevel: 0, voice: false });
    const exercise = createExerciseController({ refresh() {} });
    const questionId = "line-scam-1";
    exercise.start(null, questionId);
    exercise.render();
    assert.match(quizBody.innerHTML, /data-chat-compose/);
    assert.equal((quizBody.innerHTML.match(/data-chat-reply=/g) ?? []).length, 2);
    assert.doesNotMatch(quizBody.innerHTML, /<select/);
    assert.doesNotMatch(quizBody.innerHTML, /你會怎麼回覆|data-answer=/);

    exercise.sendChatMessage("accept");
    assert.equal(exercise.getSession().answered, false);
    const acceptedReply = "好啊，我幫你投票！我現在就點連結。";
    assert.match(quizBody.innerHTML, new RegExp(acceptedReply));
    assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal|data-q1-result-modal/);
    const acceptedTimerEntry = [...timers.entries()].find(([, timer]) => timer.delay === 1000);
    assert.ok(acceptedTimerEntry, "the result waits one second after the reply appears");
    const storageKey = "vault-training-v1";
    assert.equal(JSON.parse(localValues.get(storageKey)).attempts.some((attempt) => attempt.id === questionId), false);
    let persisted = JSON.stringify([...sessionValues.values(), ...localValues.values()]);
    assert.equal(persisted.includes(acceptedReply), false, "chat messages stay in memory");
    timers.delete(acceptedTimerEntry[0]);
    acceptedTimerEntry[1].callback();
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, false);
    assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /這次答錯了/);
    assert.doesNotMatch(quizBody.innerHTML, new RegExp(bank.find((item) => item.id === questionId).explain));
    assert.match(quizBody.innerHTML, new RegExp(acceptedReply));
    assert.equal(JSON.parse(localValues.get(storageKey)).attempts.some((attempt) => attempt.id === questionId && !attempt.correct), true);
    location.hash = "#exercise";
    const beforeResize = renderCount;
    for (const height of [810, 760, 844]) {
      window.innerHeight = height;
      onResize({ type: "resize" });
    }
    assert.equal(renderCount, beforeResize, "mobile toolbar changes must not recreate the open wallet");
    exercise.next();
    assert.equal(exercise.getSession().complete, false, "the wrong result cannot be skipped before dismissing its popup");
    exercise.dismissWrongAnswer();
    assert.equal(location.hash, "#explanation");
    exercise.render();
    assert.match(quizBody.innerHTML, /line-chat-q1-wrong-explanation/);
    assert.match(quizBody.innerHTML, new RegExp(bank.find((item) => item.id === questionId).explain));
    assert.match(quizBody.innerHTML, /安全的做法/);
    assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal|line-chat-device/);
    const afterDismissal = renderCount;
    window.innerHeight = 760;
    onResize({ type: "resize" });
    assert.ok(renderCount > afterDismissal, "the explanation can reflow after dismissal");

    exercise.start(null, questionId);
    exercise.render();
    const refusal = "不好意思，我不認識你，不會幫忙投票，也不會點連結。";
    exercise.sendChatMessage("refuse");
    assert.match(quizBody.innerHTML, new RegExp(refusal));
    assert.doesNotMatch(quizBody.innerHTML, /好的，不好意思打擾了/);
    const safeTimerEntry = [...timers.entries()].find(([, timer]) => timer.delay === 1000);
    assert.ok(safeTimerEntry, "the safe result waits exactly one second after the refusal bubble");
    timers.delete(safeTimerEntry[0]);
    safeTimerEntry[1].callback();
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, true);
    assert.doesNotMatch(quizBody.innerHTML, /data-q1-result-modal|安全選擇/);
    assert.match(quizBody.innerHTML, /answer-page|line-chat-q1-focus-result/);
    assert.match(quizBody.innerHTML, /答對了/);
    assert.match(quizBody.innerHTML, /安全的做法/);
    assert.match(quizBody.innerHTML, new RegExp(bank.find((item) => item.id === questionId).explain));
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device/);
    assert.doesNotMatch(quizBody.innerHTML, /href="https?:|<form|<input/);

    updateSettings({ fontLevel: 2, voice: false });
    exercise.start(null, questionId);
    exercise.render();
    assert.match(quizBody.innerHTML, /data-chat-reply="refuse"/);
    exercise.sendChatMessage("refuse");
    const largeQ1TimerEntry = [...timers.entries()].find(([, timer]) => timer.delay === 1000);
    assert.ok(largeQ1TimerEntry);
    timers.delete(largeQ1TimerEntry[0]);
    largeQ1TimerEntry[1].callback();
    assert.doesNotMatch(quizBody.innerHTML, /data-q1-result-modal|安全選擇/);
    assert.match(quizBody.innerHTML, /line-chat-q1-focus-result/);
    assert.match(quizBody.innerHTML, /答對了/);
    assert.match(quizBody.innerHTML, /安全的做法/);

    exercise.start(null, questionId);
    exercise.render();
    exercise.sceneAction("open-fake-site");
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-q1-focus-result|wrong-answer-explanation/);
    assert.doesNotMatch(quizBody.innerHTML, new RegExp(bank.find((item) => item.id === questionId).explain));
    assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /知道了，查看解析/);
    exercise.dismissWrongAnswer();
    assert.equal(location.hash, "#explanation");
    exercise.render();
    assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /line-chat-q1-wrong-explanation/);
    assert.match(quizBody.innerHTML, /你點開的是仿冒投票頁/);
    assert.match(quizBody.innerHTML, /安全的做法|trap-details/);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device/);

    updateSettings({ fontLevel: 0, voice: false });
    localValues.set("vault-levels-v1", JSON.stringify({ sharedMoney: 100 }));
    exercise.start(null, questionId);
    exercise.sceneAction("open-fake-site");
    assert.equal(exercise.getSession().money, 0);
    assert.equal(exercise.getSession().lastMoneyLoss, 100);
    const wrongAttemptsAfterDebit = JSON.parse(localValues.get(storageKey)).attempts
      .filter((attempt) => attempt.id === questionId && !attempt.correct).length;
    assert.match(quizBody.innerHTML, /data-bankrupt-modal/);
    assert.match(quizBody.innerHTML, /我的錢包用完了/);
    assert.match(quizBody.innerHTML, /assets\/bankrupt-meme\.png/);
    assert.match(quizBody.innerHTML, /wrong-answer-explanation/);
    assert.match(quizBody.innerHTML, new RegExp(bank.find((item) => item.id === questionId).explain));
    assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /本次扣款<\/dt><dd>−NT\$100/);

    exercise.dismissBankruptcy();
    assert.equal(exercise.getSession(), null, "the bankruptcy confirmation returns to the lobby instead of resuming practice");
    assert.equal(location.hash, "home");
    assert.equal(JSON.parse(localValues.get(storageKey)).attempts
      .filter((attempt) => attempt.id === questionId && !attempt.correct).length, wrongAttemptsAfterDebit);

    await t.test("leaving during a reply resolves it once and a correct level survives going home", () => {
      Object.defineProperty(globalThis, "NodeFilter", { configurable: true, value: { SHOW_TEXT: 4 } });
      document.createTreeWalker = () => ({ nextNode: () => null });
      quizBody.querySelectorAll = () => [];
      const wallet = () => JSON.parse(localValues.get("vault-levels-v1"));
      exercise.startLevel("line", 1);
      exercise.sendChatMessage("accept");
      const pending = [...timers.values()].find(timer => timer.delay === 1000);
      assert.ok(pending);
      exercise.settleReply();
      pending.callback();
      assert.equal(wallet().sharedMoney, 900);
      assert.equal(wallet().line.misses[1], 1);
      assert.equal(wallet().line.cleared, 0);
      exercise.dismissWrongAnswer();
      exercise.next();
      exercise.sendChatMessage("refuse");
      exercise.settleReply();
      assert.equal(wallet().line.cleared, 1, "saved before tapping Next");
      exercise.leaveLevel("#home");
      assert.equal(wallet().line.results.length, 1);
      assert.equal(exercise.getSession(), null);
    });

    persisted = JSON.stringify([...sessionValues.values(), ...localValues.values()]);
    assert.equal(persisted.includes(refusal), false);
    assert.equal(persisted.includes(acceptedReply), false);
    assert.equal(JSON.parse(localValues.get(storageKey)).attempts.some((attempt) => attempt.id === questionId && !attempt.correct), true);
  } finally {
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    updateSettings({
      fontLevel: previousSettings.fontLevel,
      voice: previousSettings.voice,
      speechLanguage: previousSettings.speechLanguage,
    });
  }
});

test("question 5 begins in chat with one merged message and no choices; question 9 begins with a stranger's job message", () => {
  const call = bank.find((item) => item.id === "line-scam-5");
  const initial = renderLineChatQuestion(call, { index: 0, qs: [call], interactionStage: "chat" });
  assert.match(initial, /line-chat-device/);
  assert.match(initial, /line-chat-message-avatar/);
  assert.doesNotMatch(initial, /客服留下訊息|line-chat-safety-note|line-chat-segment-label|先看情境/);
  assert.match(initial, /您好，我是 LINE 官方客服。系統偵測到您的帳號有異常交易/);
  assert.equal((initial.match(/line-chat-incoming-bubble/g) || []).length, 1);
  assert.doesNotMatch(initial, /data-scene-action="answer-call"|data-scene-action="decline-call"|data-answer=|class="line-chat-reply"/);
  assert.doesNotMatch(initial, /你會怎麼處理/);

  const incoming = renderLineChatQuestion(call, { index: 0, qs: [call], interactionStage: "call-incoming" });
  assert.match(incoming, /要接通這通視訊通話嗎/);
  assert.match(incoming, /<strong>拒接<\/strong>/);
  assert.match(incoming, /<strong>通話<\/strong>/);
  assert.match(incoming, /視訊來電中/);
  assert.doesNotMatch(incoming, /本機模擬|不會接通真實電話|啟用相機/);

  const job = bank.find((item) => item.id === "line-scam-9");
  const html = renderLineChatQuestion(job, { index: 0, qs: [job] });
  assert.match(html, /line-chat-message-avatar/);
  assert.doesNotMatch(html, /line-chat-scene-card/);
  assert.doesNotMatch(html, /line-chat-safety-note|line-chat-segment-label|先看情境/);
  assert.match(html, /居家打字／商品點讚員/);
  assert.match(html, /時薪 NT\$500/);
  assert.match(html, /陌生人/);
  assert.match(html, /data-scene-action="join-job-chat">聊天<\/button>/);
  assert.doesNotMatch(html, /NT\$1,000 保證金/);
  assert.doesNotMatch(html, /data-answer=|class="line-chat-reply"/);
});

test("question 9 reveals the job scam in sequence before the local payment and block steps", () => {
  const question = bank.find((item) => item.id === "line-scam-9");
  const qs = [question];
  assert.ok(existsSync(new URL("../dist/assets/line_a_7.mp3", import.meta.url)), "the supplied incoming-message sound is packaged with the app");
  const initial = renderLineChatQuestion(question, { index: 0, qs });
  assert.match(initial, /data-scene-action="join-job-chat"/);
  assert.ok(!initial.includes(`<h1>${question.title}</h1>`));
  assert.match(initial, /您好，我是居家兼職招募人員/);
  assert.match(initial, /時薪 NT\$500/);
  assert.doesNotMatch(initial, /data-answer=|class="line-chat-reply"/);
  assert.doesNotMatch(initial, /data-scene-action="open-job-menu"/);
  assert.doesNotMatch(initial, /存摺與提款卡以發放薪資/);

  const firstReply = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-contact", jobReplyMessageCount: 1 });
  assert.match(firstReply, /太好了，錄取你了！/);
  assert.doesNotMatch(firstReply, /請點下面連結完成報到|data-scene-action="open-job-payment"|job-onboard-pay\.example/);
  assert.doesNotMatch(firstReply, /如果你的朋友有也對這份打工有興趣/);
  const contact = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-contact", jobReplyMessageCount: 2 });
  assert.match(contact, /你好，我想了解居家打字/);
  assert.match(contact, /太好了，錄取你了！/);
  assert.match(contact, /請點下面連結完成報到/);
  assert.match(contact, /如果你的朋友有也對這份打工有興趣，也歡迎按推薦給他們知道喔！/);
  assert.equal((contact.match(/class="line-chat-incoming line-chat-segment[^"]* has-message-avatar"/g) ?? []).length, 2, "the two post-reply messages are separate bubbles");
  assert.match(contact, /正式上工前請先繳 NT\$1,000 保證金/);
  assert.match(contact, /存摺與提款卡辦理薪資入帳/);
  assert.match(contact, /job-onboard-pay\.example/);
  assert.doesNotMatch(contact, /本機模擬連結/);
  assert.match(contact, /data-scene-action="open-job-payment"/);
  assert.match(contact, /data-scene-action="open-job-menu"/);
  assert.match(contact, /aria-label="開啟聊天室選單"/);
  assert.match(contact, /<button class="line-chat-menu-toggle line-chat-header-menu-toggle is-shaking"[^>]*data-scene-action="open-job-menu"/);
  assert.doesNotMatch(contact, /LINE Pay|data-answer=|class="line-chat-reply"/);

  const mutedFirst = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-contact", jobReplyMessageCount: 2, jobNotificationsMuted: true, jobReminderMessageCount: 1 });
  assert.match(mutedFirst, /class="line-chat-muted-indicator"[^>]*role="status"/);
  assert.ok(mutedFirst.indexOf("line-chat-muted-indicator") < mutedFirst.indexOf("名額只幫你保留到今天"), "the muted status sits above subsequent reminder messages");
  assert.match(mutedFirst, /<\/div><button class="secondary line-chat-read"[^>]*data-read[^>]*>唸出聊天情境和操作提示<\/button>/, "the reading prompt stays below the chat device");
  assert.doesNotMatch(mutedFirst, /line-chat-system-note[^>]*>關閉提醒不代表已受騙/);
  assert.equal((mutedFirst.match(/data-idle-label="唸出聊天情境和操作提示"/g) ?? []).length, 1, "the reading control remains singular");
  assert.match(mutedFirst, /已關閉提醒，對方仍可傳訊與來電/);
  assert.match(mutedFirst, /名額只幫你保留到今天/);
  assert.doesNotMatch(mutedFirst, /我還在等你的轉帳/);
  const mutedBoth = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-contact", jobReplyMessageCount: 2, jobNotificationsMuted: true, jobReminderMessageCount: 2 });
  assert.match(mutedBoth, /名額只幫你保留到今天/);
  assert.match(mutedBoth, /我還在等你的轉帳/);

  const checkout = renderJobOfferStage("job-payment");
  assert.match(checkout, /居家工作報到/);
  assert.doesNotMatch(checkout, /LINE Pay/);
  assert.match(checkout, /NT\$1,000/);
  assert.match(checkout, /data-scene-action="simulate-job-payment"/);
  assert.match(checkout, /class="line-job-pay-back"[^>]*data-scene-action="return-to-job-chat"/);
  assert.match(checkout, /<button class="secondary line-chat-job-back"[^>]*data-scene-action="return-to-job-chat">返回聊天室<\/button>/);
  assert.equal((checkout.match(/data-scene-action="return-to-job-chat"/g) ?? []).length, 2);
  assert.doesNotMatch(checkout, /本機教學|不連外、不收款、不收集資料/);
  assert.doesNotMatch(checkout, /<input|<form|href="https?:/);

  const warning = renderJobOfferStage("job-payment-warning");
  assert.match(warning, /這是詐騙演練/);
  assert.match(warning, /拒絕付款，不提供金融資料/);
  assert.doesNotMatch(warning, /LINE Pay/);
  assert.doesNotMatch(warning, /沒有真的扣款/);
  assert.match(warning, /data-scene-action="refuse-job-payment"/);

  const ready = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-block-ready" });
  assert.match(ready, /我拒絕付款，並退出連結/);
  assert.match(ready, /data-scene-action="open-job-menu"/);
  assert.match(ready, /<button class="line-chat-menu-toggle is-shaking"[^>]*data-scene-action="open-job-menu"/);
  assert.match(ready, /按「封鎖」完成練習/);
  assert.doesNotMatch(ready, /data-answer=|class="line-chat-reply"/);
});

test("question 9 menu exposes four ordered actions and non-blocking actions never answer the quiz", () => {
  const html = renderJobOfferStage("job-menu");
  const labels = [...html.matchAll(/<button class="line-job-menu-action(?: is-block-highlighted)?"[^>]*>(.*?)<\/button>/gs)].map((match) => match[1].replace(/<[^>]*>/g, "").trim());
  assert.deepEqual(labels, ["關閉通知", "推薦", "邀請", "封鎖"]);
  assert.match(html, /class="line-job-menu-action"[^>]*data-scene-action="confirm-job-block"/);
  assert.doesNotMatch(html, /is-block-highlighted/, "the initial menu remains unhighlighted");
  assert.match(html, /class="line-job-menu-overlay"/);
  assert.equal((html.match(/<button\b/g) ?? []).length, 5);
  assert.match(html, /<button class="line-job-overlay-back"[^>]*data-scene-action="close-job-menu"[^>]*aria-label="返回聊天室"/);
  assert.doesNotMatch(html, /line-job-menu-tip|line-job-menu-notice/);
  for (const action of ["job-menu-mute", "job-menu-recommend", "job-menu-invite", "confirm-job-block"]) {
    assert.match(html, new RegExp(`data-scene-action="${action}"`));
  }
  assert.doesNotMatch(html, /data-answer=/);
  for (const action of ["job-menu-mute", "job-menu-recommend", "job-menu-invite"]) {
    assert.doesNotMatch(html, new RegExp(`data-scene-action="${action}"[^>]*data-answer=|data-answer=[^>]*data-scene-action="${action}"`));
  }
  const mutedMenu = renderLineChatQuestion(bank.find((item) => item.id === "line-scam-9"), {
    index: 0,
    qs: [bank.find((item) => item.id === "line-scam-9")],
    interactionStage: "job-menu",
    jobNotificationsMuted: true,
  });
  assert.match(mutedMenu, /class="line-job-menu-action is-block-highlighted"[^>]*data-scene-action="confirm-job-block"/);
});

test("question 9 opens a full-screen menu with a back button and four actions", () => {
  const question = bank.find((item) => item.id === "line-scam-9");
  const qs = [question];
  const ready = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-block-ready" });
  assert.match(ready, /data-scene-action="open-job-menu"/);
  assert.match(ready, /aria-expanded="false"/);
  const menu = renderLineChatQuestion(question, { index: 0, qs, interactionStage: "job-menu" });
  assert.match(menu, /class="line-job-menu-overlay"/);
  assert.match(menu, /aria-modal="true"/);
  assert.equal((menu.match(/<button\b/g) ?? []).length, 5);
  assert.match(menu, /data-scene-action="close-job-menu"/);
  assert.doesNotMatch(menu, /line-chat-device|data-answer=/);
});

test("question 9 menu mistakes show wrong-answer results while the block path keeps its separate explanation", () => {
  const question = bank.find((item) => item.id === "line-scam-9");
  const descriptors = Object.fromEntries(
    ["window", "document", "location", "sessionStorage", "localStorage"].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  const previousSettings = getState().settings;
  const sessionValues = new Map();
  const localValues = new Map();
  const delayedCallbacks = [];
  let nextTimerId = 0;
  let audioPlays = 0;
  const savedResults = [];
  let onResize;
  const audioUrls = [];
  const quizBody = { innerHTML: "" };
  const main = { focus() {} };
  let exercise;
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => sessionValues.get(key) ?? null,
      setItem: (key, value) => sessionValues.set(key, String(value)),
      removeItem: (key) => sessionValues.delete(key),
    },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => localValues.get(key) ?? null, setItem: (key, value) => localValues.set(key, String(value)) },
  });
  Object.defineProperty(globalThis, "location", { configurable: true, value: { hash: "#exercise" } });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      title: "",
      body: { classList: { toggle() {}, remove() {} } },
      querySelectorAll: () => [],
      querySelector: (selector) => selector === "#quizBody" ? quizBody : selector === "#main" ? main : null,
    },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      history: { replaceState(_state, _title, hash) { location.hash = hash; } },
      innerWidth: 390,
      innerHeight: 844,
      visualViewport: null,
      addEventListener(type, handler) { if (type === "resize") onResize = handler; },
      setTimeout: (callback, delay) => {
        if (delay === 1000) {
          const id = ++nextTimerId;
          delayedCallbacks.push({ id, callback });
          return id;
        }
        callback();
        return 1;
      },
      clearTimeout: (id) => {
        const index = delayedCallbacks.findIndex((timer) => timer.id === id);
        if (index >= 0) delayedCallbacks.splice(index, 1);
      },
      setInterval: () => 1,
      clearInterval() {},
      dispatchEvent(event) {
        if (event.type === "vault:result-saved") savedResults.push(event.detail.questionId);
      },
      scrollTo() {},
      Audio: class {
        constructor(url) { this.src = url; this.currentTime = 0; audioUrls.push(url); }
        play() { audioPlays += 1; return Promise.resolve(); }
      },
    },
  });
  try {
    updateSettings({ fontLevel: 0, voice: false });
    exercise = createExerciseController({ refresh: () => exercise.render() });
    exercise.start(null, "line-scam-9");
    exercise.sceneAction("join-job-chat");
    assert.equal(exercise.getSession().jobReplyMessageCount, 1);
    assert.match(quizBody.innerHTML, /太好了，錄取你了！/);
    assert.doesNotMatch(quizBody.innerHTML, /請點下面連結完成報到|data-scene-action="open-job-payment"/);
    assert.equal(audioPlays, 1, "the first incoming message plays the supplied sound");
    assert.equal(delayedCallbacks.length, 1, "the second incoming message waits one second");
    delayedCallbacks.shift().callback();
    assert.equal(exercise.getSession().jobReplyMessageCount, 2);
    assert.match(quizBody.innerHTML, /請點下面連結完成報到/);
    assert.match(quizBody.innerHTML, /data-scene-action="open-job-payment"/);
    assert.equal(audioPlays, 2, "the second incoming message also plays the sound");
    assert.ok(audioUrls[0].endsWith("/dist/assets/line_a_7.mp3"));
    exercise.sceneAction("open-job-payment");
    assert.equal(exercise.getSession().interactionStage, "job-payment");
    exercise.sceneAction("return-to-job-chat");
    assert.equal(exercise.getSession().interactionStage, "job-contact");
    assert.match(quizBody.innerHTML, /你好，我想了解居家打字/);
    exercise.sceneAction("open-job-payment");
    exercise.sceneAction("return-to-job-chat");
    assert.equal(exercise.getSession().interactionStage, "job-contact");
    assert.match(quizBody.innerHTML, /data-scene-action="open-job-payment"/);

    exercise.sceneAction("open-job-menu");
    assert.equal(exercise.getSession().interactionStage, "job-menu");
    assert.equal(exercise.getSession().answered, false);
    assert.equal(exercise.getSession().money, 1000);
    assert.equal((quizBody.innerHTML.match(/<button\b/g) ?? []).length, 5);
    assert.match(quizBody.innerHTML, /class="line-job-menu-overlay"/);
    assert.equal(restoreSession(bank).jobMenuReturnStage, "job-contact");
    exercise.sceneAction("close-job-menu");
    assert.equal(exercise.getSession().interactionStage, "job-contact");
    assert.equal(exercise.getSession().answered, false);
    assert.equal(exercise.getSession().money, 1000);
    assert.match(quizBody.innerHTML, /你好，我想了解居家打字/);
    assert.match(quizBody.innerHTML, /data-scene-action="open-job-payment"/);
    assert.doesNotMatch(quizBody.innerHTML, /我拒絕付款，並退出連結/);
    exercise.sceneAction("open-job-menu");
    exercise.sceneAction("job-menu-mute");
    assert.equal(exercise.getSession().jobNotificationsMuted, true);
    assert.equal(exercise.getSession().jobReminderMessageCount, 1);
    assert.equal(exercise.getSession().answered, false);
    assert.equal(exercise.getSession().money, 1000, "closing notifications does not deduct money");
    assert.equal(audioPlays, 2, "notification-close messages are silent");
    assert.match(quizBody.innerHTML, /class="line-chat-muted-indicator"[^>]*role="status"/);
    assert.ok(quizBody.innerHTML.indexOf("line-chat-muted-indicator") < quizBody.innerHTML.indexOf("名額只幫你保留到今天"));
    assert.match(quizBody.innerHTML, /<\/div><button class="secondary line-chat-read"[^>]*data-read[^>]*>唸出聊天情境和操作提示<\/button>/);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-system-note[^>]*>關閉提醒不代表已受騙/);
    assert.equal((quizBody.innerHTML.match(/data-idle-label="唸出聊天情境和操作提示"/g) ?? []).length, 1);
    assert.match(quizBody.innerHTML, /名額只幫你保留到今天/);
    assert.doesNotMatch(quizBody.innerHTML, /我還在等你的轉帳/);
    assert.match(quizBody.innerHTML, /line-chat-muted-indicator/);
    assert.match(quizBody.innerHTML, /已關閉提醒，對方仍可傳訊與來電/);
    assert.match(quizBody.innerHTML, /line-chat-muted-indicator[^>]*>[\s\S]*?<svg[^>]*aria-hidden="true"/);
    assert.match(quizBody.innerHTML, /class="line-chat-menu-toggle line-chat-header-menu-toggle is-shaking"[^>]*data-scene-action="open-job-menu"/);
    const mutedRestored = restoreSession(bank);
    assert.equal(mutedRestored.jobNotificationsMuted, true);
    assert.equal(mutedRestored.jobReminderMessageCount, 1);
    assert.equal(delayedCallbacks.length, 1, "the second silent reminder waits one second");
    delayedCallbacks.shift().callback();
    assert.equal(exercise.getSession().jobReminderMessageCount, 2);
    assert.match(quizBody.innerHTML, /我還在等你的轉帳/);
    assert.equal(audioPlays, 2, "the delayed reminder also remains silent");
    assert.equal(exercise.getSession().money, 1000);
    assert.equal(exercise.getSession().answered, false);
    exercise.sceneAction("open-job-menu");
    assert.match(quizBody.innerHTML, /class="line-job-menu-action is-block-highlighted"[^>]*data-scene-action="confirm-job-block"/);
    exercise.sceneAction("confirm-job-block");
    exercise.sceneAction("confirm-job-block");
    assert.equal(exercise.getSession().interactionStage, "job-blocked");
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, true);
    assert.equal(exercise.getSession().money, 1000);
    assert.match(quizBody.innerHTML, /line-job-explanation-pending/);
    assert.match(quizBody.innerHTML, /已封鎖/);
    assert.doesNotMatch(quizBody.innerHTML, /答對了|answer-success-banner/);
    assert.equal(exercise.canShowJobBlockExplanation(), false);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device|line-job-explanation-page|line-job-explanation-overlay/);
    assert.equal(delayedCallbacks.length, 1);
    delayedCallbacks.shift().callback();
    assert.equal(location.hash, "#explanation");
    assert.match(quizBody.innerHTML, /line-job-explanation-page/);
    assert.equal((quizBody.innerHTML.match(/答對了/g) || []).length, 1);
    assert.doesNotMatch(quizBody.innerHTML, /line-job-explanation-pending/);
    assert.equal(exercise.canShowJobBlockExplanation(), true);
    assert.deepEqual(savedResults, ["line-scam-9"]);
    assert.equal(exercise.getSession().score, 1);
    quizBody.innerHTML = quizBody.innerHTML.replace("<details ", "<details open ");
    window.innerHeight -= 60;
    onResize();
    assert.match(quizBody.innerHTML, /<details open /, "resizing keeps the existing verdict and expanded explanation");
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device|line-job-explanation-overlay|role="dialog"/);
    assert.match(quizBody.innerHTML, /為什麼要小心？/);
    assert.ok(quizBody.innerHTML.includes(question.explain));
    assert.match(quizBody.innerHTML, /data-next/);
    updateSettings({ fontLevel: 2, voice: false });
    exercise.render();
    assert.match(quizBody.innerHTML, /line-job-explanation-page/);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device|line-job-focus-result/);
    updateSettings({ fontLevel: 0, voice: false });

    exercise.getSession().qs.push(bank.find((item) => item.id === "line-scam-1"));
    exercise.next();
    assert.equal(location.hash, "#exercise");
    assert.equal(exercise.getSession().index, 1);
    assert.equal(exercise.getSession().answered, false);
    assert.match(quizBody.innerHTML, /line-chat-device/);

    for (const fontLevel of [0, 2]) {
      updateSettings({ fontLevel, voice: false });
      exercise.start(null, "line-scam-9");
      const expectedBalance = exercise.getSession().money - 100;
      exercise.sceneAction("join-job-chat");
      delayedCallbacks.shift().callback();
      exercise.sceneAction("open-job-payment");
      assert.match(quizBody.innerHTML, /data-scene-action="simulate-job-payment"/);
      exercise.sceneAction("simulate-job-payment");
      assert.equal(exercise.getSession().answered, true);
      assert.equal(exercise.getSession().correct, false);
      assert.equal(exercise.getSession().money, expectedBalance);
      assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
      assert.match(quizBody.innerHTML, /assets\/wrong-answer-meme\.png/);
      assert.match(quizBody.innerHTML, /−NT\$100/);
      assert.match(quizBody.innerHTML, /知道了，查看解析/);
      assert.doesNotMatch(quizBody.innerHTML, /line-job-payment-warning|wrong-answer-explanation/);
      assert.doesNotMatch(quizBody.innerHTML, new RegExp(question.explain));
      exercise.next();
      assert.equal(exercise.getSession().complete, false);
      exercise = createExerciseController({ refresh: () => exercise.render() });
      exercise.render();
      assert.equal(exercise.getSession().money, expectedBalance, "refresh does not deduct twice");
      assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
      assert.match(quizBody.innerHTML, /assets\/wrong-answer-meme\.png/);
      assert.doesNotMatch(quizBody.innerHTML, /wrong-answer-explanation|line-job-payment-warning/);
      exercise.dismissWrongAnswer();
      assert.equal(location.hash, "#explanation");
      assert.match(quizBody.innerHTML, /wrong-answer-explanation/);
      assert.match(quizBody.innerHTML, /class="answer-poster"><img src="assets\/poster-165\.jpg"/, "the explanation page carries the 165 poster");
      assert.match(quizBody.innerHTML, new RegExp(question.explain));
      assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal|line-chat-device/);
    }
    updateSettings({ fontLevel: 0, voice: false });
    exercise.start(null, "line-scam-9");
    const legacyBalance = exercise.getSession().money - 100;
    exercise.sceneAction("join-job-chat");
    delayedCallbacks.shift().callback();
    exercise.sceneAction("open-job-payment");
    const legacyWarning = JSON.parse(sessionValues.get("vault-exercise-v1"));
    legacyWarning.interactionStage = "job-payment-warning";
    sessionValues.set("vault-exercise-v1", JSON.stringify(legacyWarning));
    exercise = createExerciseController({ refresh: () => exercise.render() });
    exercise.render();
    assert.equal(exercise.getSession().money, legacyBalance);
    assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.doesNotMatch(quizBody.innerHTML, /line-job-payment-warning/);

    const openMenu = (money) => {
      localValues.set("vault-levels-v1", JSON.stringify({ sharedMoney: money }));
      exercise.start(null, "line-scam-9");
      exercise.render();
      exercise.sceneAction("join-job-chat");
      assert.equal(delayedCallbacks.length, 1);
      delayedCallbacks.shift().callback();
      exercise.sceneAction("open-job-payment");
      exercise.sceneAction("refuse-job-payment");
      exercise.sceneAction("open-job-menu");
    };

    openMenu(300);
    assert.equal(restoreSession(bank).jobMenuReturnStage, "job-block-ready");
    exercise.sceneAction("close-job-menu");
    assert.equal(exercise.getSession().interactionStage, "job-block-ready");
    assert.match(quizBody.innerHTML, /我拒絕付款，並退出連結/);
    assert.equal(exercise.getSession().money, 300);
    exercise.sceneAction("open-job-menu");
    exercise.sceneAction("job-menu-recommend");
    assert.equal(exercise.getSession().money, 200);
    assert.equal(exercise.getSession().lastMoneyLoss, 100);
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, false);
    assert.equal(exercise.getSession().wrongActionPending, false);
    assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /−NT\$100/);
    assert.doesNotMatch(quizBody.innerHTML, /data-bankrupt-modal/);
    updateSettings({ fontLevel: 2, voice: false });
    exercise.render();
    assert.match(quizBody.innerHTML, /「推薦」不會封鎖對方/);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device|data-scene-action="open-job-menu"|再次選擇「封鎖」/);
    updateSettings({ fontLevel: 0, voice: false });
    exercise.dismissWrongAnswer();
    exercise.render();
    assert.match(quizBody.innerHTML, /為什麼錯/);
    assert.match(quizBody.innerHTML, /「推薦」不會封鎖對方/);
    assert.match(quizBody.innerHTML, /data-next/);
    assert.match(quizBody.innerHTML, /安全的做法/);
    assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal|data-bankrupt-modal|trap-details/);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device|data-scene-action="open-job-menu"|知道了，回聊天室/);

    openMenu(300);
    exercise.sceneAction("job-menu-invite");
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, false);
    assert.equal(exercise.getSession().money, 200);
    assert.match(quizBody.innerHTML, /「邀請」不會封鎖對方/);
    assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
    exercise.next();
    assert.equal(exercise.getSession().complete, false);
    exercise.dismissWrongAnswer();
    exercise.next();
    assert.equal(exercise.getSession().complete, true);

    openMenu(100);
    const soundCountBeforeMute = audioPlays;
    exercise.sceneAction("job-menu-mute");
    assert.equal(exercise.getSession().money, 100, "closing notifications does not deduct from the wallet");
    assert.equal(exercise.getSession().lastMoneyLoss, 0);
    assert.equal(exercise.getSession().jobNotificationsMuted, true);
    assert.equal(exercise.getSession().jobReminderMessageCount, 1);
    assert.equal(exercise.getSession().answered, false, "closing notifications is not treated as a scam outcome");
    assert.match(quizBody.innerHTML, /名額只幫你保留到今天/);
    assert.doesNotMatch(quizBody.innerHTML, /我還在等你的轉帳/);
    assert.equal(audioPlays, soundCountBeforeMute, "notification-close messages do not play sound");
    assert.equal(delayedCallbacks.length, 1);
    delayedCallbacks.shift().callback();
    assert.equal(exercise.getSession().jobReminderMessageCount, 2);
    assert.match(quizBody.innerHTML, /我還在等你的轉帳/);
    assert.equal(audioPlays, soundCountBeforeMute, "the second notification-close message is also silent");
    assert.equal(exercise.getSession().money, 100);
    assert.equal(exercise.getSession().answered, false);
    exercise.close("home");
    assert.equal(exercise.getSession(), null);
    assert.equal(location.hash, "home");

    sessionValues.set("vault-exercise-v1", JSON.stringify({
      ids: ["line-scam-9"],
      index: 0,
      score: 0,
      answered: false,
      complete: false,
      selectedAnswer: null,
      branchPath: [],
      branchFlow: false,
      money: 200,
      lastMoneyLoss: 100,
      wrongAnswerAcknowledged: true,
      wrongActionPending: true,
      wrongActionReason: "「邀請」不會封鎖對方，詐騙帳號仍可繼續聯絡你；應選「封鎖」完成處理。",
      bankruptAcknowledged: false,
      nextId: null,
      questionView: "read",
      readerOffset: 0,
      readerHistory: [],
      interactionStage: "job-block-ready",
      jobMenuReturnStage: "job-block-ready",
      sentMessage: "",
    }));
    exercise = createExerciseController({ refresh() {} });
    exercise.render();
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().wrongActionPending, false);
    assert.match(quizBody.innerHTML, /「邀請」不會封鎖對方/);
    assert.doesNotMatch(quizBody.innerHTML, /line-chat-device|知道了，回聊天室|再次選擇「封鎖」/);
  } finally {
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    updateSettings({
      fontLevel: previousSettings.fontLevel,
      voice: previousSettings.voice,
      speechLanguage: previousSettings.speechLanguage,
    });
  }
});

test("question 9 chat never appends its correct-answer explanation below the conversation", () => {
  const question = bank.find((item) => item.id === "line-scam-9");
  const html = renderLineChatQuestion(question, {
    index: 0,
    qs: [question],
    answered: true,
    correct: true,
    selectedAnswer: question.answer,
    interactionStage: "job-blocked",
  });
  assert.doesNotMatch(html, /line-job-inline-success|line-job-focus-result|答對了|安全做法|為什麼要小心/);
  assert.match(html, /已封鎖這個帳號/);
  assert.match(html, /<button type="button" disabled>已退出<\/button>/);
  assert.doesNotMatch(html, /line-chat-composer|data-answer=|class="line-chat-reply"/);
});

test("question 9 safe block completion is simulated and does not block a real LINE account", () => {
  const result = renderJobBlockResult();
  assert.match(result, /已封鎖/);
  assert.doesNotMatch(result, /沒有操作真實 LINE/);
  assert.doesNotMatch(result, /data-answer=/);
});

test("question 5 wrong answer shows the reason and safe action", () => {
  const question = bank.find((item) => item.id === "line-scam-5");
  const risk = renderSupportCallResult(question, { correct: false, index: 0, qs: [question] });
  assert.match(risk, /為什麼錯/);
  assert.match(risk, /已接通就立即掛斷，別分享螢幕/);
  assert.match(risk, new RegExp(question.explain));
  assert.doesNotMatch(risk, /安全做法|立即拒接|未接通|帳號異常/);
  assert.match(risk, /data-next/);
  assert.doesNotMatch(risk, /data-scene-action|data-answer=|getUserMedia|getDisplayMedia/);

  const safe = renderSupportCallResult(question, { correct: true, index: 0, qs: [question] });
  assert.match(safe, /answer-success-badge.*<span>答對了<\/span>/);
  assert.match(safe, /LINE 官方客服不會來電要求你開啟螢幕共享/);
  assert.match(safe, /安全的做法<\/h2>/);
  assert.match(safe, /data-next/);

  const incoming = renderSupportCallStage("call-incoming", question, { index: 0, qs: [question] });
  assert.match(incoming, /data-scene-action="answer-call"/);
  assert.match(incoming, /data-scene-action="decline-call"/);
});

test("question 5 preserves the one-second first call, rings again after 1.5 seconds, then shows the safe result", () => {
  const audioElements = [];
  class FakeAudio {
    constructor(src) {
      this.src = src;
      this.loop = false;
      this.preload = "";
      this.currentTime = 0;
      this.paused = true;
      this.playCalls = 0;
      this.pauseCalls = 0;
      this.loadCalls = 0;
      audioElements.push(this);
    }
    play() {
      this.playCalls += 1;
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.pauseCalls += 1;
      this.paused = true;
    }
    load() { this.loadCalls += 1; }
  }
  const descriptors = Object.fromEntries(
    ["window", "document", "location", "sessionStorage", "localStorage", "Audio"].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  const previousSettings = getState().settings;
  const values = new Map();
  const timers = new Map();
  const runTimer = (delay) => {
    const entry = [...timers.entries()].filter(([, timer]) => timer.delay === delay).at(-1);
    assert.ok(entry, `a ${delay}ms timeout is scheduled`);
    timers.delete(entry[0]);
    entry[1].callback();
  };
  let nextTimerId = 0;
  const quizBody = { innerHTML: "" };
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => null, setItem() {} },
  });
  Object.defineProperty(globalThis, "Audio", {
    configurable: true,
    value: FakeAudio,
  });
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { hash: "#exercise" },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      title: "",
      body: { classList: { toggle() {}, remove() {} } },
      querySelector: (selector) => selector === "#quizBody" ? quizBody : selector === "#main" ? { focus() {} } : null,
    },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: 390,
      innerHeight: 844,
      visualViewport: null,
      addEventListener() {},
      setTimeout: (callback, delay) => {
        const id = ++nextTimerId;
        timers.set(id, { callback, delay });
        return id;
      },
      clearTimeout: (id) => timers.delete(id),
      setInterval: () => 1,
      clearInterval() {},
      dispatchEvent() {},
      scrollTo() {},
    },
  });

  try {
    updateSettings({ fontLevel: 0, voice: false });
    const exercise = createExerciseController({ refresh() {} });
    exercise.start(null, "line-scam-5");
    exercise.render();
    assert.equal(exercise.getSession().interactionStage, "chat");
    assert.match(quizBody.innerHTML, /line-chat-incoming-bubble/);
    assert.doesNotMatch(quizBody.innerHTML, /support-call-screen is-incoming|data-scene-action="answer-call"/);
    const [ringAudio, declineAudio] = audioElements;
    assert.match(ringAudio.src, /lineapp_ring_16k\.mp3$/);
    assert.equal(ringAudio.loop, true);
    assert.match(declineAudio.src, /lineapp_end_16k\.wav$/);
    assert.equal(declineAudio.loop, false);
    exercise.suspendTimers();
    assert.equal([...timers.values()].some(timer => timer.delay === 1000), false, "no incoming call behind the pause dialog");
    exercise.render();
    runTimer(1000);
    assert.equal(exercise.getSession().interactionStage, "call-incoming");
    assert.match(quizBody.innerHTML, /support-call-screen is-incoming/);
    assert.equal(ringAudio.playCalls, 1, "the ringtone starts once and loops via the audio element");

    exercise.sceneAction("answer-call");
    assert.equal(ringAudio.paused, true, "answering stops the ringtone");
    assert.equal(declineAudio.playCalls, 0, "answering does not play the reject sound");
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, false);
    assert.equal(exercise.getSession().interactionStage, "call-result-risk");
    assert.match(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /這次答錯了/);
    assert.match(quizBody.innerHTML, /知道了，查看解析/);
    assert.match(quizBody.innerHTML, /為什麼錯/);
    assert.doesNotMatch(quizBody.innerHTML, /安全做法|話術陷阱|立即拒接並掛斷/);
    exercise.next();
    assert.equal(exercise.getSession().complete, false);
    exercise.dismissWrongAnswer();
    exercise.render();
    assert.doesNotMatch(quizBody.innerHTML, /data-wrong-answer-modal/);
    assert.match(quizBody.innerHTML, /為什麼錯/);
    assert.doesNotMatch(quizBody.innerHTML, /support-call-screen is-active|data-scene-action="toggle-video"/);

    exercise.start(null, "line-scam-5");
    exercise.render();
    const ringPlayCountBeforeFirst = ringAudio.playCalls;
    const declinePlayCountBeforeFirst = declineAudio.playCalls;
    runTimer(1000);
    assert.equal(exercise.getSession().callCount, 1);
    assert.equal(exercise.getSession().interactionStage, "call-incoming");
    assert.equal(ringAudio.playCalls, ringPlayCountBeforeFirst + 1, "the first call starts the looping ringtone");
    assert.equal(ringAudio.loop, true);
    assert.equal(ringAudio.paused, false);
    exercise.render();
    assert.equal(ringAudio.playCalls, ringPlayCountBeforeFirst + 1, "a rerender does not duplicate ringtone playback");
    exercise.sceneAction("decline-call");
    assert.equal(ringAudio.paused, true, "the first ringtone stops immediately on reject");
    assert.equal(ringAudio.currentTime, 0, "the stopped ringtone is rewound");
    assert.equal(declineAudio.playCalls, declinePlayCountBeforeFirst + 1, "the first rejection plays the end sound once");
    assert.equal(exercise.getSession().answered, false);
    assert.equal(exercise.getSession().interactionStage, "call-declined");
    assert.equal((quizBody.innerHTML.match(/support-call-missed-call/g) || []).length, 1);
    assert.match(quizBody.innerHTML, /第 1 通模擬視訊來電/);
    assert.doesNotMatch(quizBody.innerHTML, /support-call-screen is-incoming/);

    const ringPlayCountBeforeSecond = ringAudio.playCalls;
    runTimer(1500);
    assert.equal(exercise.getSession().callCount, 2);
    assert.equal(exercise.getSession().interactionStage, "call-incoming");
    assert.match(quizBody.innerHTML, /support-call-screen is-incoming/);
    assert.equal(ringAudio.playCalls, ringPlayCountBeforeSecond + 1, "the second call also starts the looping ringtone");
    assert.equal(ringAudio.loop, true);
    assert.equal(ringAudio.paused, false);
    assert.equal((quizBody.innerHTML.match(/support-call-missed-call/g) || []).length, 1, "the first missed call remains in the chat under the second call");

    exercise.sceneAction("decline-call");
    assert.equal(ringAudio.paused, true, "the second ringtone stops immediately on reject");
    assert.equal(declineAudio.playCalls, declinePlayCountBeforeFirst + 2, "the second rejection plays the end sound once");
    assert.equal(exercise.getSession().answered, false);
    assert.equal(exercise.getSession().interactionStage, "call-final-declined");
    assert.equal((quizBody.innerHTML.match(/support-call-missed-call/g) || []).length, 2);
    assert.match(quizBody.innerHTML, /第 2 通模擬視訊來電/);
    assert.doesNotMatch(quizBody.innerHTML, /support-call-screen is-incoming/);

    runTimer(1000);
    assert.equal(exercise.getSession().answered, true);
    assert.equal(exercise.getSession().correct, true);
    assert.equal(exercise.getSession().interactionStage, "call-result-safe");
    assert.match(quizBody.innerHTML, /answer-success-badge.*<span>答對了<\/span>/);
    assert.match(quizBody.innerHTML, /立即掛斷/);
  } finally {
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    updateSettings({
      fontLevel: previousSettings.fontLevel,
      voice: previousSettings.voice,
      speechLanguage: previousSettings.speechLanguage,
    });
  }
});

test("large-type LINE reading keeps the incoming bubble text separate from its chat header", () => {
  const question = bank.find((item) => item.id === "line-scam-1");
  assert.equal(
    focusText({ qs: [question], index: 0, branchFlow: false, answered: false }),
    question.text,
  );
});

test("large-type question 5 opens in chat without options", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  const quizBody = { innerHTML: "" };
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { querySelector: (selector) => selector === "#quizBody" ? quizBody : null },
  });
  try {
    const question = bank.find((item) => item.id === "line-scam-5");
    renderFocusExercise({
      qs: [question], index: 0, answered: false, branchFlow: false,
      questionView: "read", interactionStage: "chat",
    });
    assert.match(quizBody.innerHTML, /line-chat-device/);
    assert.match(quizBody.innerHTML, /line-chat-incoming-bubble/);
    assert.doesNotMatch(quizBody.innerHTML, /support-call-screen is-incoming|data-scene-action="answer-call"|data-answer=/);
    assert.equal((quizBody.innerHTML.match(/line-chat-incoming-bubble/g) || []).length, 1);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else delete globalThis.document;
  }
});

test("large-type question 5 displays the large safe-result card after declining", () => {
  const question = bank.find((item) => item.id === "line-scam-5");
  const quizBody = { innerHTML: "" };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { querySelector: (selector) => selector === "#quizBody" ? quizBody : null },
  });
  try {
    renderFocusExercise({
      qs: [question], index: 0, answered: true, correct: true,
      selectedAnswer: 1, branchFlow: false, interactionStage: "call-result-safe",
    });
    assert.match(quizBody.innerHTML, /support-call-result is-safe/);
    assert.match(quizBody.innerHTML, /answer-success-badge.*<span>答對了<\/span>/);
    assert.match(quizBody.innerHTML, /立即掛斷/);
    assert.match(quizBody.innerHTML, /data-next/);
    assert.doesNotMatch(quizBody.innerHTML, /class="reading-copy"|class="focus-controls"/);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else delete globalThis.document;
  }
});

test("LINE chat rendering escapes message content and contact names", () => {
  const question = {
    ...bank.find((item) => item.id === "line-scam-1"),
    sender: "<script>阿明</script>",
    text: "<img src=x onerror=alert(1)>",
  };
  const html = renderLineChatQuestion(question, { index: 0, qs: [question] });
  assert.match(html, /&lt;script&gt;阿明&lt;\/script&gt;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<script>|<img src=x/);
});

test("only a depleted level run tells the player their topic will restart", () => {
  const level = renderBankruptcyModal({ loss: 100, restartTheme: true });
  assert.match(level, /補回 NT\$1,000/);
  assert.match(level, /第 1 關/);
  assert.match(level, /data-bankrupt-dismiss>返回關卡地圖/);
  assert.doesNotMatch(renderBankruptcyModal({ loss: 100 }), /第 1 關/);
  const replay = renderWrongAnswerModal(0, { balance: 0 });
  assert.match(replay, /沒有扣款/);
  assert.doesNotMatch(replay, /補回|第 1 關/);
});

test("bankruptcy reminder displays the supplied meme from the local assets folder", () => {
  assert.ok(existsSync(new URL("../dist/assets/bankrupt-meme.png", import.meta.url)));
  const html = renderBankruptcyModal();
  assert.match(html, /data-bankrupt-modal/);
  assert.match(html, /我的錢包用完了/);
  assert.match(html, /assets\/bankrupt-meme\.png/);
  assert.match(html, /我破產了/);
  assert.match(html, /返回首頁/);
  assert.match(html, /data-bankrupt-dismiss/);
});

test("wrong-answer prompt shows deduction, balance, and the illustration at once", () => {
  assert.ok(existsSync(new URL("../dist/assets/wrong-answer-meme.png", import.meta.url)));
  assert.ok(existsSync(new URL("../dist/assets/poster-165.jpg", import.meta.url)));
  const html = renderWrongAnswerModal(100, { balance: 900, reason: "這段解析不應出現在錢包提醒裡" });
  assert.match(html, /data-wrong-answer-modal role="dialog" aria-modal="true"/);
  assert.match(html, /這次答錯了/);
  assert.match(html, /assets\/wrong-answer-meme\.png/);
  assert.match(html, /<picture class="wallet-reminder-illustration">/);
  assert.doesNotMatch(html, /<details/);
  assert.match(html, /<dt>本次扣款<\/dt><dd>−NT\$100/);
  assert.match(html, /<dt>我的錢包<\/dt><dd>NT\$900<\/dd>/);
  assert.equal(html.match(/NT\$900/g)?.length, 1, "one stable balance for both the screen and assistive technology");
  assert.match(html, /data-wallet-before="1000" data-wallet-balance="900"/);
  assert.match(html, /知道了，查看解析/);
  assert.match(html, /data-wrong-answer-dismiss/);
  assert.doesNotMatch(html, /這段解析|wrong-answer-modal-explanation|為什麼錯/);
});


test("large-type question 9 keeps the full interactive chat flow and never shows answer cards", () => {
  const question = bank.find((item) => item.id === "line-scam-9");
  const quizBody = { innerHTML: "" };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { querySelector: (selector) => selector === "#quizBody" ? quizBody : null },
  });
  try {
    const session = { qs: [question], index: 0, answered: false, branchFlow: false, questionView: "choose", jobReplyMessageCount: 2 };
    renderFocusExercise({ ...session, interactionStage: "chat" });
    assert.match(quizBody.innerHTML, /data-scene-action="join-job-chat"/);
    assert.doesNotMatch(quizBody.innerHTML, /class="options"|data-answer=/);
    renderFocusExercise({ ...session, interactionStage: "job-contact" });
    assert.match(quizBody.innerHTML, /存摺與提款卡辦理薪資入帳/);
    assert.match(quizBody.innerHTML, /data-scene-action="open-job-payment"/);
    assert.doesNotMatch(quizBody.innerHTML, /class="options"|data-answer=/);
    renderFocusExercise({ ...session, interactionStage: "job-payment" });
    assert.match(quizBody.innerHTML, /模擬付款頁/);
    assert.match(quizBody.innerHTML, /data-scene-action="simulate-job-payment"/);
    renderFocusExercise({ ...session, interactionStage: "job-payment-warning" });
    assert.match(quizBody.innerHTML, /受騙警示/);
    assert.match(quizBody.innerHTML, /data-scene-action="refuse-job-payment"/);
    assert.match(quizBody.innerHTML, /唸出聊天情境和操作提示/);
    renderFocusExercise({ ...session, interactionStage: "job-block-ready" });
    assert.match(quizBody.innerHTML, /安全封鎖/);
    assert.match(quizBody.innerHTML, /我拒絕付款，並退出連結/);
    assert.match(quizBody.innerHTML, /data-scene-action="open-job-menu"/);
    assert.doesNotMatch(quizBody.innerHTML, /class="options"|data-answer=/);
    renderFocusExercise({ ...session, interactionStage: "job-menu" });
    assert.match(quizBody.innerHTML, /聊天室選單/);
    assert.match(quizBody.innerHTML, /關閉通知/);
    assert.match(quizBody.innerHTML, /class="line-job-menu-overlay"/);
    assert.match(quizBody.innerHTML, /data-scene-action="close-job-menu"/);
    assert.equal((quizBody.innerHTML.match(/<button\b/g) ?? []).length, 5);
    renderFocusExercise({ ...session, answered: true, correct: true, interactionStage: "job-blocked" });
    assert.doesNotMatch(quizBody.innerHTML, /line-job-focus-result|line-job-explanation-page|答對了|安全做法|為什麼要小心/);
    assert.match(quizBody.innerHTML, /已封鎖這個帳號/);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else delete globalThis.document;
  }
});

test("online voices start with a short first piece and keep the Taiwanese mark on every piece", async () => {
  const { splitSpeech, createRemoteSpeech } = await import("../dist/js/features/remote-speech.js");
  const text = "喂，你臆看覓我是啥人？著啦，是我花花啦！我換新的號碼矣。阮老爸這馬佇急診，愛先納兩萬八，你先借我，今暗就還你。毋通敲我舊的號碼，彼支歹去矣。";
  const pieces = splitSpeech(text);
  assert.ok(pieces.length >= 2);
  assert.ok(pieces[0].length <= 40, "first piece is short so the first sound comes quickly");
  assert.equal(pieces.join(""), text.replace(/\s/g, ""));
  const asked = [];
  const played = [];
  const speech = createRemoteSpeech({
    label: "台語",
    resolveAudio: async (piece) => { asked.push(piece); return `https://example.test/${asked.length}.wav`; },
    createAudio: (url) => {
      const audio = { play: () => { played.push(url); setTimeout(() => audio.onended?.(), 0); return Promise.resolve(); }, pause() {}, removeAttribute() {}, load() {} };
      return audio;
    },
  });
  await speech.speak("\u2063" + text);
  assert.equal(played.length, pieces.length, "every piece is played in order");
  assert.ok(asked.every((piece) => piece.startsWith("\u2063")), "each piece stays marked as Taiwanese text");
});
