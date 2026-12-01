import { LEVEL_COUNT, canPlayLevel, canReplayLevel, getLevelProgress, levelThemes, moneyBeforeLevel, noteLevelReplay, recordLevelMiss, recordLevelResult, resetLevels } from "../core/levels.js?v=nav-3";
import { toast } from "../components/notifications.js?v=nav-3";
import { completionCard } from "../components/completion.js?v=nav-3";
import { renderFocusExercise } from "./focus-reader.js?v=nav-3";
import {
  renderBankruptcyModal,
  branchCallSpeech as branchCallSpeechFor,
  branchStageSpeech as branchStageSpeechFor,
  branchLayout,
  contactBanner,
  createCallUi,
  PHONE_CALL_BANKRUPT_IMAGE,
  PHONE_CALL_WRONG_IMAGE,
  renderBranchStage,
  renderCorrectAnswerModal,
  renderMoneyBar,
  renderWrongAnswerModal,
} from "./branch-chat.js?v=rp-full-20261201";
import { escapeHtml, renderJobBlockResult, renderLineChatQuestion, renderSupportCallResult } from "./line-chat.js?v=nav-3";
import { PHONE_CALL_STARTING_MONEY, STARTING_MONEY, applyWrongAnswerPenalty } from "../core/money.js?v=nav-3";
import { compactOptions } from "../data/compact-options.js?v=nav-3";
import { $ } from "../core/dom.js?v=nav-3";
import { bank, types } from "../data/questions.js?v=nav-3";
import {
  getState,
  recordResult,
  recordScenarioResult,
} from "../core/store.js?v=nav-3";
import { selectQuestions } from "../core/engine.js?v=rp-20261201";
import { readLastRandomPracticeQuestionIds, rememberRandomPracticeQuestionIds } from "../core/random-practice.js?v=rp-20261201";
import { restoreSession, saveSession } from "../core/session.js?v=rp-full-20261201";
import { say, setSpeechLanguage, stopSpeech, isSpeaking } from "./accessibility.js?v=nav-3";
import { createEmbeddedShopController } from "./fake-shop.js?v=rp-full-20261201";
import { recordShopResult } from "../core/store.js?v=nav-3";
import { createCallRingtone, createPhoneRingtone, playKeypadTone } from "./call-ringtone.js?v=nav-3";
const JOB_CHAT_SOUND_URL = new URL("../../assets/line_a_7.mp3", import.meta.url).href;
export function createExerciseController({ refresh }) {
  let session = restoreSession(bank);
  let embeddedShop = null;
  let lastFocusSpeech = "";
  const callRingtone = createCallRingtone();
  const phoneRingtone = createPhoneRingtone();
  let branchRedialTimer = null;
  let lastBranchCallSpeech = "";
  let callUi = createCallUi();
  let branchCorrectModal = false;
  // 即時字幕 preference (desktop only; phone-sized screens always show captions via CSS).
  let captionsOn = (() => {
    try { return localStorage.getItem("vault-call-captions") !== "off"; } catch { return true; }
  })();
  function saveCaptionsPref() {
    try { localStorage.setItem("vault-call-captions", captionsOn ? "on" : "off"); } catch {}
  }
  let phoneBannerTimer = null;
  let facetimeTimer = null;
  let callClockTimer = null;
  let callIncomingTimer = null;
  let callResultTimer = null;
  let chatReplyTimer = null;
  let chatDraft = "";
  let chatMessages = [];
  let chatReplyPending = false;
  let chatPendingAnswerIndex = null;
  let q1ResultModalVisible = false;
  let jobBlockExplanationTimer = null;
  let jobReminderFollowupTimer = null;
  let jobReplyFollowupTimer = null;
  let jobArrivalAudio = null;
  function clearChatReplyTimer() {
    if (chatReplyTimer !== null) {
      window.clearTimeout?.(chatReplyTimer);
      chatReplyTimer = null;
    }
  }
  function resetChatComposer() {
    clearChatReplyTimer();
    chatDraft = "";
    chatMessages = [];
    chatReplyPending = false;
    chatPendingAnswerIndex = null;
    q1ResultModalVisible = false;
  }
  function clearJobBlockExplanationTimer() {
    if (jobBlockExplanationTimer !== null) {
      window.clearTimeout?.(jobBlockExplanationTimer);
      jobBlockExplanationTimer = null;
    }
  }
  function clearJobReminderFollowupTimer() {
    if (jobReminderFollowupTimer !== null) {
      window.clearTimeout?.(jobReminderFollowupTimer);
      jobReminderFollowupTimer = null;
    }
  }
  function clearJobReplyFollowupTimer() {
    if (jobReplyFollowupTimer !== null) {
      window.clearTimeout?.(jobReplyFollowupTimer);
      jobReplyFollowupTimer = null;
    }
  }
  function isJobReplyDeliveryStage() {
    return ["job-contact", "job-block-ready"].includes(session?.interactionStage) ||
      (session?.interactionStage === "job-menu" && ["job-contact", "job-block-ready"].includes(session.jobMenuReturnStage));
  }
  function playJobIncomingSound() {
    if (session?.qs[session.index]?.id !== "line-scam-9" || session.jobNotificationsMuted === true) return;
    const AudioConstructor = globalThis.window?.Audio || globalThis.Audio;
    if (typeof AudioConstructor !== "function") return;
    try {
      if (!jobArrivalAudio) {
        jobArrivalAudio = new AudioConstructor(JOB_CHAT_SOUND_URL);
        jobArrivalAudio.src = JOB_CHAT_SOUND_URL;
        jobArrivalAudio.preload = "auto";
      }
      try { jobArrivalAudio.currentTime = 0; } catch {}
      const result = jobArrivalAudio.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {}
  }
  function syncJobReplyFollowupTimer() {
    const shouldWaitForSecondReply =
      session?.qs[session.index]?.id === "line-scam-9" &&
      isJobReplyDeliveryStage() &&
      session.jobReplyMessageCount < 2 &&
      !session.answered &&
      !session.complete;
    if (!shouldWaitForSecondReply) {
      clearJobReplyFollowupTimer();
      return;
    }
    if (jobReplyFollowupTimer !== null) return;
    const pendingSession = session;
    jobReplyFollowupTimer = window.setTimeout(() => {
      jobReplyFollowupTimer = null;
      if (
        session !== pendingSession ||
        session?.qs[session.index]?.id !== "line-scam-9" ||
        !isJobReplyDeliveryStage() ||
        session.jobReplyMessageCount >= 2 ||
        session.answered ||
        session.complete
      ) return;
      session.jobReplyMessageCount = 2;
      saveSession(session);
      playJobIncomingSound();
      renderQuestion({ suppressSpeech: true });
    }, 1000);
  }
  function syncJobReminderFollowupTimer() {
    const shouldWaitForSecondMessage =
      session?.qs[session.index]?.id === "line-scam-9" &&
      session?.jobNotificationsMuted === true &&
      session.jobReminderMessageCount === 1 &&
      !session.answered &&
      !session.complete;
    if (!shouldWaitForSecondMessage) {
      clearJobReminderFollowupTimer();
      return;
    }
    if (jobReminderFollowupTimer !== null) return;
    const pendingSession = session;
    jobReminderFollowupTimer = window.setTimeout(() => {
      jobReminderFollowupTimer = null;
      if (
        session !== pendingSession ||
        session?.qs[session.index]?.id !== "line-scam-9" ||
        session.jobNotificationsMuted !== true ||
        session.jobReminderMessageCount !== 1 ||
        session.answered ||
        session.complete
      ) return;
      session.jobReminderMessageCount = 2;
      saveSession(session);
      renderQuestion({ suppressSpeech: true });
    }, 1000);
  }
  function isJobBlockAnswer() {
    const question = session?.qs[session.index];
    return Boolean(
      question?.interaction === "job-offer" &&
      session?.answered &&
      session.correct &&
      session.interactionStage === "job-blocked",
    );
  }
  function isQ1WrongAnswer() {
    const question = session?.qs[session.index];
    return Boolean(
      question?.id === "line-scam-1" &&
      session?.answered &&
      session.correct === false,
    );
  }
  function isJobPaymentWrongAnswer() {
    return Boolean(
      session?.qs[session.index]?.id === "line-scam-9" &&
      session.answered && session.correct === false &&
      session.interactionStage === "job-payment-warning",
    );
  }
  function syncJobBlockExplanationTimer() {
    if (!session?.blockExplanationPending || jobBlockExplanationTimer !== null) return;
    const pendingSession = session;
    jobBlockExplanationTimer = window.setTimeout(() => {
      jobBlockExplanationTimer = null;
      if (session !== pendingSession || !session?.blockExplanationPending || !isJobBlockAnswer()) return;
      session.blockExplanationPending = false;
      session.blockExplanationVisible = true;
      saveSession(session);
      location.hash = "#explanation";
      refresh();
      window.scrollTo(0, 0);
      $("#main")?.focus({ preventScroll: true });
    }, 1000);
  }
  function chatViewState(question = session?.qs[session.index]) {
    return question?.interaction === "vote-link" && question.id === "line-scam-1"
      ? { draft: chatDraft, messages: chatMessages, pending: chatReplyPending }
      : {};
  }
  // The phone-call practice uses its own bankruptcy picture; everything else keeps the shared one.
  function bankruptModal() {
    return isCallQuestion() ? renderBankruptcyModal(PHONE_CALL_BANKRUPT_IMAGE) : renderBankruptcyModal();
  }
  function renderMoneyModal() {
    if (!session) return "";
    if (session.wrongActionPending) {
      if (session.money === 0) {
        if (!session.bankruptAcknowledged) return bankruptModal();
        if (session.lastMoneyLoss > 0) return "";
      }
      return !session.wrongAnswerAcknowledged
        ? renderWrongAnswerModal(session.lastMoneyLoss)
        : "";
    }
    if (session.answered && session.correct === false) {
      if (session.money === 0) {
        if (!session.bankruptAcknowledged) return bankruptModal();
        if (session.lastMoneyLoss > 0) return "";
      }
      return !session.wrongAnswerAcknowledged
        ? renderWrongAnswerModal(session.lastMoneyLoss, isCallQuestion() ? { title: "答錯了！你的錢被騙走了", ...PHONE_CALL_WRONG_IMAGE } : undefined)
        : "";
    }
    return session.money === 0 && !session.bankruptAcknowledged
      ? bankruptModal()
      : "";
  }
  function clearCallIncomingTimer() {
    if (callIncomingTimer !== null) {
      window.clearTimeout?.(callIncomingTimer);
      callIncomingTimer = null;
    }
  }
  function clearCallResultTimer() {
    if (callResultTimer !== null) {
      window.clearTimeout?.(callResultTimer);
      callResultTimer = null;
    }
  }
  function isCallQuestion() {
    return Boolean(session?.branchFlow || (session?.randomPractice && session.qs[session.index]?.branchScenario));
  }
  function isBranchRinging() {
    return Boolean(isCallQuestion() && !session.answered && session.interactionStage === "branch-ringing");
  }
  function isBranchInCall() {
    return Boolean(isCallQuestion() && !session.answered && session.interactionStage === "chat");
  }
  function clearBranchRedialTimer() {
    if (branchRedialTimer !== null) {
      window.clearTimeout?.(branchRedialTimer);
      branchRedialTimer = null;
    }
  }
  function resetCallUi() {
    callUi = createCallUi();
    if (phoneBannerTimer !== null) window.clearTimeout?.(phoneBannerTimer);
    if (facetimeTimer !== null) window.clearTimeout?.(facetimeTimer);
    phoneBannerTimer = null;
    facetimeTimer = null;
  }
  function rerenderPhone(focusAction) {
    renderQuestion({ suppressSpeech: true });
    if (focusAction) $(`[data-scene-action="${focusAction}"]`)?.focus({ preventScroll: true });
  }
  function showPhoneBanner(text, duration = 4500) {
    callUi.banner = text;
    if (phoneBannerTimer !== null) window.clearTimeout?.(phoneBannerTimer);
    phoneBannerTimer = window.setTimeout(() => {
      phoneBannerTimer = null;
      if (callUi.banner !== text || !isBranchInCall()) return;
      callUi.banner = "";
      const active = document.activeElement?.dataset?.sceneAction;
      rerenderPhone(active);
    }, duration);
  }
  function phoneAction(action, question) {
    if (action === "phone-mute") {
      callUi.muted = !callUi.muted;
      showPhoneBanner(callUi.muted ? "已靜音：對方聽不到你" : "已取消靜音");
    } else if (action === "phone-speaker") {
      callUi.speaker = !callUi.speaker;
      showPhoneBanner(callUi.speaker ? "已開啟擴音" : "已關閉擴音");
    } else if (action === "phone-keypad") {
      callUi.view = "keypad";
      callUi.banner = "";
      rerenderPhone("phone-digit-1");
      return;
    } else if (action === "phone-keypad-hide" || action === "phone-contacts-close") {
      const from = callUi.view;
      callUi.view = "keys";
      callUi.banner = "";
      rerenderPhone(from === "keypad" ? "phone-keypad" : callUi.contactsMode === "add" ? "phone-add" : "phone-contacts");
      return;
    } else if (action.startsWith("phone-digit-")) {
      const raw = action.slice("phone-digit-".length);
      const key = raw === "star" ? "*" : raw === "hash" ? "#" : raw;
      playKeypadTone(key);
      callUi.digits = (callUi.digits + key).slice(-16);
    } else if (action === "phone-add" || action === "phone-contacts") {
      callUi.view = "contacts";
      callUi.contactsMode = action === "phone-add" ? "add" : "browse";
      callUi.banner = "";
      rerenderPhone("phone-contacts-close");
      return;
    } else if (action.startsWith("phone-contact-")) {
      showPhoneBanner(contactBanner(action.slice("phone-contact-".length), question), 6000);
    } else if (action === "phone-facetime") {
      if (callUi.facetime === "requesting") return;
      callUi.facetime = "requesting";
      showPhoneBanner("正在邀請對方使用 FaceTime 視訊…", 10000);
      if (facetimeTimer !== null) window.clearTimeout?.(facetimeTimer);
      facetimeTimer = window.setTimeout(() => {
        facetimeTimer = null;
        if (!isBranchInCall()) return;
        callUi.facetime = "declined";
        showPhoneBanner("對方拒絕了視訊。就算有視訊也可能造假，還是要用原本的電話確認。", 7000);
        rerenderPhone(document.activeElement?.dataset?.sceneAction);
      }, 2200);
    } else return;
    rerenderPhone(action);
  }
  // Slide the phone and the panel from their old positions to the new ones (FLIP), so the whole group glides together.
  function slideCallLayout(previousPhone, previousPanel) {
    const phone = $(".call-sim-phone");
    const panel = $(".call-sim-panel");
    if (!phone || typeof phone.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const current = phone.getBoundingClientRect();
    const dx = previousPhone.left - current.left;
    const dy = previousPhone.top - current.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    const timing = { duration: 700, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
    phone.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], timing);
    if (!panel) return;
    const panelNow = panel.getBoundingClientRect();
    const px = previousPanel ? previousPanel.left - panelNow.left : 0;
    const py = previousPanel ? previousPanel.top - panelNow.top : 0;
    panel.animate([{ opacity: 0.35, transform: `translate(${px}px, ${py}px)` }, { opacity: 1, transform: "translate(0, 0)" }], timing);
  }
  // Soft cross-fade of the phone screen and a gentle staggered rise of the panel content.
  function animateCallStage() {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ease = "cubic-bezier(0.32, 0.72, 0, 1)";
    const screen = $(".iphone-screen");
    if (typeof screen?.animate !== "function") return;
    screen.animate(
      [{ opacity: 0, transform: "scale(1.035)", filter: "blur(6px)" }, { opacity: 1, transform: "scale(1)", filter: "blur(0)" }],
      { duration: 460, easing: ease },
    );
    const items = [];
    for (const child of $(".call-sim-panel")?.children ?? []) {
      if (child.classList.contains("call-choices")) items.push(...child.children);
      else if (!child.hidden) items.push(child);
    }
    items.slice(0, 10).forEach((element, index) => {
      element.animate(
        [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 520, delay: 80 + index * 60, easing: ease, fill: "backwards" },
      );
    });
  }
  // Speech for the call practice follows the chosen reading language (台語 has its own wording).
  function speechLanguage() {
    return getState().settings.speechLanguage;
  }
  function branchCallSpeech(question) {
    return branchCallSpeechFor(question, speechLanguage());
  }
  function branchStageSpeech(currentSession, options = {}) {
    return branchStageSpeechFor(currentSession, { ...options, language: speechLanguage() });
  }
  function syncCallRingtone(question) {
    if (question?.interaction === "support-call" && !session?.answered && session?.interactionStage === "call-incoming")
      callRingtone.start();
    else callRingtone.stop();
    if (isBranchRinging() && branchRedialTimer === null) phoneRingtone.start();
    else phoneRingtone.stop();
  }
  function syncCallIncomingTimer(question) {
    const stage = session?.interactionStage;
    const shouldRing = question?.interaction === "support-call" && !session?.answered &&
      ((stage === "chat" && session.callCount === 0) || (stage === "call-declined" && session.callCount === 1));
    if (!shouldRing) {
      clearCallIncomingTimer();
      return;
    }
    if (callIncomingTimer !== null) return;
    const expectedStage = stage;
    const scheduledSession = session;
    const delay = stage === "chat" ? 1000 : 1500;
    callIncomingTimer = window.setTimeout(() => {
      callIncomingTimer = null;
      if (session !== scheduledSession || session.answered || session.qs[session.index]?.id !== question.id || session.interactionStage !== expectedStage) return;
      session.interactionStage = "call-incoming";
      session.callCount = expectedStage === "chat" ? 1 : 2;
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(".support-call-screen.is-incoming")?.focus({ preventScroll: true });
    }, delay);
  }
  function syncCallResultTimer(question) {
    if (question?.interaction !== "support-call" || session?.answered || session?.interactionStage !== "call-final-declined") {
      clearCallResultTimer();
      return;
    }
    if (callResultTimer !== null) return;
    const scheduledSession = session;
    callResultTimer = window.setTimeout(() => {
      callResultTimer = null;
      if (session !== scheduledSession || session.answered || session.qs[session.index]?.id !== question.id || session.interactionStage !== "call-final-declined") return;
      session.interactionStage = "call-result-safe";
      answer(1);
    }, 1000);
  }
  function supportCallStageSpeech(question) {
    if (!question || question.interaction !== "support-call" || session.answered)
      return "";
    const firstLine = question.segments?.[0]?.text || question.text;
    const secondLine = question.segments?.[1]?.text || question.text;
    if (session.interactionStage === "call-incoming")
      return `收到第 ${session.callCount || 1} 通自稱 LINE 官方客服的模擬視訊來電。請選擇拒接或通話；這不會啟動相機、麥克風或連接真實服務。`;
    if (session.interactionStage === "chat")
      return "聊天室收到一則自稱 LINE 官方客服的訊息。一秒後會出現模擬視訊來電；所有操作都只在本機，不會連接真實服務。";
    if (session.interactionStage === "call-declined")
      return "你已拒接第一通來電，聊天室已留下未接來電訊息；一點五秒後，對方會再打來第二通模擬來電。";
    if (session.interactionStage === "call-final-declined")
      return "你已拒接第二通來電，聊天室記下兩通未接來電；接著顯示安全做法。所有來電都只是本機模擬。";
    if (session.interactionStage === "call-active")
      return `模擬通話進行中。對方說：${firstLine}。按結束通話會回到原聊天室，繼續查看訊息與後續選項。`;
    if (session.interactionStage === "call-ended")
      return `你已結束模擬通話並返回原聊天室。對方剛才說：${firstLine}。你可以查看對方接著提出的要求。`;
    if (["call-followup", "call-followup-declined", "call-followup-missed"].includes(session.interactionStage))
      return `客服接著說：${secondLine}。${["call-followup-declined", "call-followup-missed"].includes(session.interactionStage) ? "你可以拒絕螢幕共享，或查看其他做法。" : "你可以模擬開啟螢幕共享、查看員工證，或按結束通話返回聊天室。"}`;
    if (session.interactionStage === "screen-share")
      return "你被騙了！這是螢幕共享情境模擬，沒有分享手機畫面。假客服可能看見驗證碼、密碼和金融操作。你可以停止模擬共享查看結果，或安全掛斷。";
    return "你已安全掛斷模擬來電。";
  }
  function syncCallClock() {
    if (callClockTimer !== null) {
      window.clearInterval(callClockTimer);
      callClockTimer = null;
    }
    const clock = $(`[data-call-clock]`);
    if (!clock) return;
    const startedAt = Number(clock.dataset.callStart);
    const tick = () => {
      const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      clock.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    };
    tick();
    callClockTimer = window.setInterval(tick, 1000);
  }
  function jobStageSpeech() {
    const question = session?.qs[session.index];
    if (session?.answered || question?.interaction !== "job-offer") return "";
    if (session.interactionStage === "chat")
      return "一位陌生人傳來時薪五百元的居家打字或點讚工作邀約。按回覆陌生人，看看對方接著會提出什麼要求。這是本機模擬，不會傳送真實訊息。";
    if (session.interactionStage === "job-contact")
      return "你已模擬回覆陌生人。對方要求上工前先繳保證金，或交出存摺和提款卡，接著傳來付款連結。按開啟連結，只會進入本機仿電子支付頁。";
    if (session.interactionStage === "job-payment")
      return "這是仿電子支付頁面，只是本機模擬，不會連網或扣款。畫面要求先繳一千元保證金。按模擬付款只會顯示受騙警示；也可以拒付並退出。";
    if (session.interactionStage === "job-payment-warning")
      return "你被騙了！要求求職者先繳保證金，或提供存摺、提款卡，是重大警訊。剛才只是本機模擬，沒有連到任何支付服務或銀行，也沒有真的扣款。請拒付並回聊天室選單封鎖。";
    if (session.interactionStage === "job-block-ready")
      return "你已拒付並退出模擬付款頁。不要交錢，也不要交出存摺或提款卡。請按聊天室右上角的選單，再從四個操作按鈕中選擇封鎖，完成練習。這是本機模擬，不會操作真實 LINE。";
    if (session.interactionStage === "job-menu")
      return `${session.jobMenuNotice || "聊天室選單已開啟。"}「關閉通知」只會靜音提醒，不會封鎖；推薦或邀請也不會停止聯絡。若要停止對方傳訊和來電，請按「封鎖」。所有操作都不會影響真實 LINE。`;
    return "";
  }
  // Play one level of a theme: a single question with the theme's carried-over wallet.
  function startLevel(themeId, level, { replay = false } = {}) {
    const theme = levelThemes[themeId];
    if (!theme || theme.mode === "shop") return;
    if (replay ? !canReplayLevel(themeId, level) : !canPlayLevel(themeId, level)) return;
    const question = bank.find((item) => item.id === theme.ids[level - 1]);
    if (!question) return;
    const money = replay ? moneyBeforeLevel(themeId, level) : getLevelProgress(themeId).money;
    start(theme.mode, null, { questions: [question], money, level, theme: themeId, replay });
  }
  // Keep a wrong answer's lost money even if the player leaves before retrying.
  function settleMiss() {
    if (!session?.level || session.replay || !session.answered || session.correct !== false || session.missRecorded) return;
    recordLevelMiss(session.levelTheme, session.level, session.money);
    session.missRecorded = true;
  }
  // Leave the level from the 返回 button / header (after the confirmation).
  function leaveLevel() {
    if (!session) return;
    const destination = session.level ? `levels-${session.levelTheme}` : "practice";
    settleMiss();
    closeQuiz(destination);
  }
  function finishLevel() {
    const themeId = session.levelTheme;
    const level = session.level;
    if (session.correct === false) {
      // Not cleared: play the same level again until it is answered correctly.
      const replay = session.replay === true;
      settleMiss();
      startLevel(themeId, level, { replay });
      toast(`再試一次第 ${level} 關，答對才能過關。`);
      return;
    }
    if (session.replay) {
      noteLevelReplay(themeId, level);
      closeQuiz(`levels-${themeId}`);
      return;
    }
    const progress = recordLevelResult(themeId, level, {
      correct: session.correct,
      moneyAfter: session.money,
      optionIndex: session.selectedAnswer,
      declined: session.declinedCall === true,
    });
    // The phone-call levels together form the familiar-caller scenario; save it once all three are done.
    if (themeId === "call" && level === LEVEL_COUNT && progress?.results?.length === LEVEL_COUNT) {
      try {
        const path = progress.results.map((step) => {
          const question = bank.find((item) => item.id === step.questionId);
          return { nodeId: question.id, questionId: question.id, optionIndex: step.optionIndex, optionText: question.options[step.optionIndex], correct: step.correct };
        });
        const last = bank.find((item) => item.id === path.at(-1).questionId);
        recordScenarioResult({
          scenarioId: last.branchScenario,
          path,
          endingId: last.endingIds[path.at(-1).optionIndex],
          score: path.filter((step) => step.correct).length,
          maxScore: path.length,
          completedAt: Date.now(),
        });
      } catch {}
    }
    closeQuiz(`levels-${themeId}`);
  }
  function start(mode, id, options = {}) {
    clearJobBlockExplanationTimer();
    clearJobReminderFollowupTimer();
    clearJobReplyFollowupTimer();
    clearCallIncomingTimer();
    clearCallResultTimer();
    callRingtone.stop();
    callRingtone.stopDecline();
    resetChatComposer();
    const previousRandomIds = mode === "random" ? readLastRandomPracticeQuestionIds() : [];
    const qs = options.questions || selectQuestions(bank, getState().attempts, mode, id, previousRandomIds);
    if (!qs.length) return;
    if (mode === "random") rememberRandomPracticeQuestionIds(qs.map((question) => question.id));
    clearBranchRedialTimer();
    phoneRingtone.stop();
    lastBranchCallSpeech = "";
    branchCorrectModal = false;
    resetCallUi();
    if (mode === "borrow-branch") phoneRingtone.prepare();
    if (qs.some((question) => question.interaction === "support-call")) callRingtone.prepare();
    session = {
      qs,
      index: 0,
      score: 0,
      answered: false,
      complete: false,
      branchFlow: mode === "borrow-branch",
      randomPractice: mode === "random",
      branchScenario: mode === "borrow-branch" ? qs[0].branchScenario : null,
      nextId: null,
      selectedAnswer: null,
      branchPath: [],
      interactionStage: mode === "borrow-branch" ? "branch-ringing" : "chat",
      declineCount: 0,
      declinedCall: false,
      callStartedAt: null,
      callCount: 0,
      sentMessage: "",
      money: Number.isInteger(options.money) ? options.money : mode === "borrow-branch" ? PHONE_CALL_STARTING_MONEY : STARTING_MONEY,
      level: options.level ?? null,
      levelTheme: options.theme ?? null,
      replay: options.replay === true,
      lastMoneyLoss: 0,
      wrongAnswerAcknowledged: false,
      wrongActionPending: false,
      wrongActionReason: "",
      bankruptAcknowledged: false,
      jobNotificationsMuted: false,
      jobReminderMessageCount: 0,
      jobReplyMessageCount: 0,
    };
    saveSession(session);
    if (location.hash === "#exercise") refresh();
    else location.hash = "exercise";
  }
  function exerciseTopicName(question) {
    if (session?.randomPractice && question.branchScenario) return "熟人來電借錢";
    return types[question.type].name;
  }
  function feedback(q, correct, { includeBlockResult = true } = {}) {
    if (!correct) {
      const nextLabel = session.index + 1 === session.qs.length ? "看練習結果" : "下一題";
      const explanation = session.wrongActionReason || q.explain;
      return `<div class="quiz-top"><span>${exerciseTopicName(q)}</span><span>第 ${session.index + 1} / ${session.qs.length} 題</span></div><section class="quiz-content answer-page wrong-answer-explanation" aria-labelledby="wrong-answer-explanation-title"><h2 id="wrong-answer-explanation-title">為什麼錯</h2><p class="answer-explanation">${escapeHtml(explanation)}</p><div class="answer-actions"><button class="primary" data-next>${nextLabel} <span aria-hidden="true">→</span></button></div></section>`;
    }
    const outcomeText = q.interaction === "vote-link"
      ? ""
      : session.sceneResult || q.sceneOutcomes?.[session.selectedAnswer] || "";
    const sceneResult = outcomeText
      ? `<p class="line-scene-result${correct ? " is-safe" : ""}" role="status">${escapeHtml(outcomeText)}</p>`
      : "";
    const sentMessage = session.sentMessage
      ? `<p class="line-scene-result is-safe" role="status">你已在模擬聊天室送出：「${escapeHtml(session.sentMessage)}」</p>`
      : "";
    const blockResult = includeBlockResult && q.interaction === "job-offer" && correct && session.interactionStage === "job-blocked"
      ? renderJobBlockResult()
      : "";
    const clickedVoteLink = q.interaction === "vote-link" && session.interactionStage === "fake-site";
    const fakeSiteWarning =
      clickedVoteLink || (q.interaction === "support-call" && session.interactionStage === "screen-share")
        ? `<p class="line-scene-result" role="alert">${clickedVoteLink ? "點擊的投票頁是仿冒網站，會藉由索取手機號碼和簡訊驗證碼盜取帳號。" : "你被騙了！！這是防詐情境演練，沒有分享手機畫面。"}</p>`
        : "";
    return `<div class="quiz-top"><span>${exerciseTopicName(q)}</span><span>第 ${session.index + 1} / ${session.qs.length} 題</span></div><div class="quiz-content answer-page"><span class="answer-label">${clickedVoteLink ? "情境結果" : correct ? "✓ 答對了" : "我們一起再看一次"}</span><h1>${clickedVoteLink ? "你被騙了" : correct ? "做得好，記住這個方法。" : "下次可以這樣做。"}</h1>${blockResult}${fakeSiteWarning}${sentMessage}${sceneResult}<section class="safe-action"><h2>安全的做法</h2><p>${q.options[q.answer]}</p></section><p class="answer-explanation">${q.explain}</p><details class="trap-details"><summary>為什麼要小心？</summary><p>${q.trap}</p></details><div class="answer-actions"><button class="primary" data-next>${session.index + 1 === session.qs.length ? "看練習結果" : "下一題"} <span aria-hidden="true">→</span></button><button class="secondary" data-read data-idle-label="唸解說給我聽">唸解說給我聽</button></div></div>`;
  }
  function renderJobBlockPendingPage() {
    return `<section class="line-job-explanation-pending" role="status" aria-live="polite"><span class="line-job-explanation-pending-check" aria-hidden="true">✓</span>${renderJobBlockResult()}<p>答對了，安全解析即將開啟。</p></section>`;
  }
  function renderJobBlockExplanationPage(q) {
    const nextLabel = session.index + 1 === session.qs.length ? "看練習結果" : "下一題";
    return `<article class="line-job-explanation-page" aria-labelledby="line-job-explanation-title"><p class="line-job-explanation-page-kicker">第九題・安全解析</p><span class="line-job-explanation-kicker">✓ 答對了</span><h1 id="line-job-explanation-title">做得好，記住這個方法。</h1><section class="safe-action"><h2>安全做法</h2><p>${escapeHtml(q.options[q.answer])}</p></section><p class="line-job-explanation-copy">${escapeHtml(q.explain)}</p><details class="trap-details"><summary>為什麼要小心？</summary><p>${escapeHtml(q.trap)}</p></details><div class="line-job-explanation-actions"><button class="primary" type="button" data-next>${nextLabel} <span aria-hidden="true">→</span></button></div></article>`;
  }
  function renderQ1WrongExplanationPage(q) {
    const nextLabel = session.index + 1 === session.qs.length ? "看練習結果" : "下一題";
    const simulationNote = session.interactionStage === "fake-site"
      ? "你點開的是仿冒投票頁；這只是本機模擬，沒有連到外網，也沒有輸入資料。"
      : "你在模擬聊天室接受了陌生人的投票請託；這是本機練習，沒有傳送真實訊息。";
    return `<div class="quiz-top"><span>${exerciseTopicName(q)}</span><span>第 ${session.index + 1} / ${session.qs.length} 題</span></div><article class="quiz-content answer-page wrong-answer-explanation line-chat-q1-wrong-explanation" aria-labelledby="line-chat-q1-wrong-title"><span class="answer-label">答錯解析</span><h1 id="line-chat-q1-wrong-title">不要點陌生人傳來的投票連結</h1><p class="line-scene-result" role="status">${escapeHtml(simulationNote)}</p><section class="safe-action"><h2>安全的做法</h2><p>${escapeHtml(q.options[q.answer])}</p></section><p class="answer-explanation">${escapeHtml(q.explain)}</p><details class="trap-details"><summary>為什麼要小心？</summary><p>${escapeHtml(q.trap)}</p></details><div class="answer-actions"><button class="primary" type="button" data-next>${nextLabel} <span aria-hidden="true">→</span></button></div></article>`;
  }
  // In a level, the screens say "第 N 關" instead of "第 1 / 1 題", and the next button ends the level.
  function labelLevelScreen() {
    if (!session?.level) return;
    const body = $("#quizBody");
    if (!body) return;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const pattern = /第\s*\d+\s*\/\s*\d+\s*題/;
    for (let node = walker.nextNode(); node; node = walker.nextNode())
      if (pattern.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(pattern, `第 ${session.level} 關`);
    const label = session.answered && session.correct === false
      ? "再試一次這一關"
      : session.replay
        ? "重玩完成，回關卡地圖"
        : session.level < LEVEL_COUNT ? "過關！回關卡地圖" : "看這個主題的成績";
    body.querySelectorAll("[data-next]").forEach((button) => {
      button.innerHTML = `${label} <span aria-hidden="true">→</span>`;
    });
    body.querySelectorAll(".exercise-progress").forEach((bar) => bar.remove());
  }
  // When the screen changes (answered, next stage, next page…), stop whatever was being read
  // for the previous screen; the new screen starts its own reading if auto-read is on.
  let lastScreenKey = "";
  function screenKey() {
    if (!session) return "";
    const question = session.qs?.[session.index];
    return [session.index, question?.id, session.answered, session.complete, session.interactionStage, session.questionView, session.readerOffset ?? 0, location.hash].join("|");
  }
  function renderQuestion(options = {}) {
    const key = screenKey();
    if (key !== lastScreenKey) {
      if (lastScreenKey) stopSpeech();
      lastScreenKey = key;
    }
    renderQuestionInner(options);
    labelLevelScreen();
  }
  function renderQuestionInner({ suppressSpeech = false } = {}) {
    const q = session.qs[session.index];
    const isRandomShop = session.randomPractice && q.type === "shop";
    $("#quizBody")?.closest?.(".exercise-page")?.classList?.toggle("shop-page", isRandomShop);
    if (embeddedShop) { embeddedShop.destroy(); embeddedShop = null; }
    if (isRandomShop) {
      embeddedShop = createEmbeddedShopController({
        questionId: q.id, session: session.shopState, money: session.money,
        index: session.index, total: session.qs.length,
        onUpdate({ type, result, session: shopState }) {
          session.shopState = shopState;
          session.money = shopState.money;
          if (type === "answer" && result && !session.answered) {
            session.answered = true;
            session.correct = result.correct;
            session.selectedAnswer = result.optionIndex;
            if (result.correct) session.score++;
            recordShopResult(result);
            recordResult({ questionId: result.questionId, correct: result.correct });
          }
          saveSession(session);
        },
        onComplete() {
          session.wrongAnswerAcknowledged = true;
          next();
        },
      });
      session.shopState = embeddedShop.getSession();
      saveSession(session);
      return;
    }
    // Migrate a previously open, embedded payment warning to the new result flow.
    if (q.id === "line-scam-9" && !session.answered && session.interactionStage === "job-payment-warning") {
      answer(0);
      return;
    }
    const callOverlayOpen =
      (q.interaction === "support-call" &&
        !session.answered &&
        ["call-incoming", "call-active", "call-followup"].includes(session.interactionStage));
    syncCallRingtone(q);
    if (session.wrongActionPending && !session.answered && q.interaction === "job-offer") {
      session.answered = true;
      session.correct = false;
      session.selectedAnswer = 0;
      session.nextId = null;
      session.wrongActionPending = false;
      session.interactionStage = "job-block-ready";
      session.jobMenuReturnStage = null;
      recordResult({ questionId: q.id, correct: false });
      saveSession(session);
    }
    document.body.classList.toggle(
      "support-call-screen-open",
      callOverlayOpen,
    );
    document.body.classList.toggle(
      "support-call-chat-open",
      q.interaction === "support-call" && !session.answered && !callOverlayOpen,
    );
    if (q.interaction === "support-call") {
      if (["call-active", "call-followup"].includes(session.interactionStage))
        session.callStartedAt ||= Date.now();
      else session.callStartedAt = null;
    } else if (isCallQuestion()) {
      if (isBranchRinging()) session.callStartedAt = null;
      else session.callStartedAt ||= Date.now();
    } else session.callStartedAt = null;
    syncCallIncomingTimer(q);
    syncCallResultTimer(q);
    syncJobReplyFollowupTimer();
    syncJobReminderFollowupTimer();
    document.body.classList.toggle(
      "line-job-menu-open",
      q.interaction === "job-offer" && !session.answered && session.interactionStage === "job-menu",
    );
    syncJobBlockExplanationTimer();
    if (isJobBlockAnswer()) {
      if (!session.blockExplanationPending && !session.blockExplanationVisible) {
        session.blockExplanationVisible = true;
        session.blockExplanationDismissed = false;
        saveSession(session);
      }
      if (session.blockExplanationPending) {
        $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${renderJobBlockPendingPage()}`;
      } else if (location.hash !== "#explanation") {
        location.hash = "#explanation";
        refresh();
      } else {
        $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${renderJobBlockExplanationPage(q)}`;
      }
      return;
    }
    document.title =
      (session.answered ? "作答解說" : "正在練習") + "｜金庫防爆特攻隊";
    if (isJobPaymentWrongAnswer() && !session.wrongAnswerAcknowledged) {
      const chatSession = { ...session, answered: false, interactionStage: "job-payment" };
      const backdrop = renderLineChatQuestion(q, chatSession);
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}<div class="quiz-top"><span>${exerciseTopicName(q)}</span><span>第 ${session.index + 1} / ${session.qs.length} 題</span></div>${backdrop}${renderMoneyModal()}`;
      return;
    }
    if (q.id === "line-scam-1" && session.answered && q1ResultModalVisible) {
      const chatSession = { ...session, answered: false, correct: undefined, interactionStage: "chat" };
      const dialog = session.money === 0
        ? bankruptModal()
        : renderWrongAnswerModal(session.lastMoneyLoss);
      const chat = renderLineChatQuestion(q, chatSession, { ...chatViewState(q), pending: true });
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}<div class="quiz-top"><span>${exerciseTopicName(q)}</span><span>第 ${session.index + 1} / ${session.qs.length} 題</span></div>${chat}${dialog}`;
      return;
    }
    if (isCallQuestion()) {
      const declined = isBranchRinging() && branchRedialTimer !== null;
      const settings = getState().settings;
      const previousPhone = $(".call-sim-phone")?.getBoundingClientRect();
      const previousPanel = $(".call-sim-panel")?.getBoundingClientRect();
      const previousLayout = $(".call-sim")?.dataset.layout;
      const previousStageKey = $(".call-sim")?.dataset.stageKey;
      const modal = session.answered ? (branchCorrectModal ? renderCorrectAnswerModal(session) : renderMoneyModal()) : "";
      $("#quizBody").innerHTML = `${renderBranchStage(session, { declined, language: settings.speechLanguage, callUi, captions: captionsOn })}${modal}`;
      if (previousPhone && previousLayout && previousLayout !== branchLayout(session, captionsOn))
        slideCallLayout(previousPhone, previousPanel);
      if (previousStageKey && previousStageKey !== $(".call-sim")?.dataset.stageKey) animateCallStage();
      syncCallClock();
      if (isBranchRinging() && !declined)
        $(".iphone-round.is-accept")?.focus({ preventScroll: true });
      if (isBranchRinging() && !declined && !suppressSpeech) say(branchStageSpeech(session));
      if (isBranchInCall()) {
        const speechKey = `${session.index}:${q.id}`;
        if (!suppressSpeech && speechKey !== lastBranchCallSpeech) {
          lastBranchCallSpeech = speechKey;
          say(branchCallSpeech(q), true);
        }
      }
      return;
    }
    if (getState().settings.fontLevel >= 2) {
      renderFocusExercise(session, {
        moneyMarkup: renderMoneyBar(
          session,
          session.branchFlow ? "focus-money" : "quiz-money",
        ),
        bankruptcyMarkup: renderMoneyModal(),
        chatViewState: chatViewState(q),
      });
      if (isJobBlockAnswer() && session.blockExplanationVisible)
        $("#quizBody").innerHTML += renderJobBlockExplanationDialog(q);
      syncCallClock();
      if (callOverlayOpen)
        $(session.interactionStage === "call-incoming" ? ".support-call-screen.is-incoming" : '[data-scene-action="hangup-call"]')?.focus({ preventScroll: true });
      const speech = jobStageSpeech() || supportCallStageSpeech(q) || (
        q.interaction === "vote-link" && !session.answered && session.interactionStage === "chat"
          ? `${q.title}。${q.text}。看完訊息後，請選擇「接受」或「拒絕」，再按傳送。`
          : session.questionView === "choose" && !session.answered
          ? compactOptions[q.id].map((o, i) => i + 1 + "，" + o).join("。")
          : $(".reading-copy")?.textContent);
      if (!suppressSpeech && getState().settings.voice && speech && speech !== lastFocusSpeech) {
        lastFocusSpeech = speech;
        say(speech);
      }
      return;
    }
    const bankrupt = renderMoneyModal();
    if (session.answered && q.interaction === "support-call") {
      clearCallIncomingTimer();
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${renderSupportCallResult(q, session)}${bankrupt}`;
      syncCallClock();
      return;
    }
    if (session.answered) {
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${feedback(q, session.correct)}${bankrupt}`;
      syncCallClock();
      if (q.branchResponses?.[session.selectedAnswer]) {
        const outcome = document.createElement("section");
        outcome.className = "safe-action";
        const heading = document.createElement("h2");
        heading.textContent = "這一步會發生什麼？";
        const description = document.createElement("p");
        description.textContent = q.branchResponses[session.selectedAnswer];
        outcome.append(heading, description);
        $("#quizBody .safe-action")?.before(outcome);
      }
      if (session.branchFlow) {
        const nextButton = $("#quizBody [data-next]");
        if (nextButton)
          nextButton.innerHTML = session.nextId
            ? '下一步 <span aria-hidden="true">→</span>'
            : '看練習結果 <span aria-hidden="true">→</span>';
      }
      return;
    }
    $("#quizBody").innerHTML =
      `${renderMoneyBar(session, "quiz-money")}<div class="quiz-top"><span>${exerciseTopicName(q)}</span><span>第 ${session.index + 1} / ${session.qs.length} 題</span></div><div class="exercise-progress" aria-label="目前第 ${session.index + 1} 題，共 ${session.qs.length} 題"><i style="width:${((session.index + 1) / session.qs.length) * 100}%"></i></div>${renderLineChatQuestion(q, session, chatViewState(q))}${bankrupt}`;
    syncCallClock();
    if (callOverlayOpen)
      $(session.interactionStage === "call-incoming" ? ".support-call-screen.is-incoming" : '[data-scene-action="hangup-call"]')?.focus({ preventScroll: true });
    if (!suppressSpeech) say(jobStageSpeech() || supportCallStageSpeech(q) || (
      q.interaction === "vote-link"
        ? `${q.title}。${q.text}。看完訊息後，請選擇「接受」或「拒絕」，再按傳送。`
        : q.title + "。" + q.text + "。你會怎麼做？" + q.options.map((o, i) => i + 1 + "，" + o).join("。")),
    );
  }
  function answer(i, { fromChatReply = false, wrongReason = "" } = {}) {
    if (!session || session.answered || session.complete) return;
    const q = session.qs[session.index];
    if (!Number.isInteger(i) || i < 0 || i >= q.options.length) return;
    if (q.interaction === "job-offer" && i === q.answer && session.interactionStage !== "job-blocked") return;
    clearJobReminderFollowupTimer();
    clearJobReplyFollowupTimer();
    clearChatReplyTimer();
    chatPendingAnswerIndex = null;
    q1ResultModalVisible =
      q.id === "line-scam-1" &&
      i !== q.answer &&
      (fromChatReply || (session.interactionStage === "fake-site" && session.money > 100));
    if (!q1ResultModalVisible) {
      chatReplyPending = false;
      chatDraft = "";
      chatMessages = [];
    }
    clearCallIncomingTimer();
    clearCallResultTimer();
    if (isCallQuestion()) {
      stopSpeech();
      resetCallUi();
      branchCorrectModal = i === q.answer;
    }
    session.answered = true;
    session.readerOffset = 0;
    session.readerHistory = [];
    session.selectedAnswer = i;
    session.nextId = session.branchFlow ? q.next[i] ?? null : null;
    session.correct = i === q.answer;
    session.lastMoneyLoss = 0;
    session.wrongActionPending = false;
    session.wrongActionReason = wrongReason;
    session.sceneResult = q.interaction === "vote-link" ? "" : q.sceneOutcomes?.[i] || "";
    let moneyLoss = 0;
    if (!session.correct) {
      const debit = applyWrongAnswerPenalty(session.money ?? STARTING_MONEY);
      session.money = debit.money;
      moneyLoss = debit.loss;
      session.lastMoneyLoss = debit.loss;
      session.wrongAnswerAcknowledged = false;
    }
    if (session.correct) session.score++;
    if (session.branchFlow)
      session.branchPath.push({
        nodeId: q.id,
        questionId: q.id,
        optionIndex: i,
        optionText: q.options[i],
        correct: session.correct,
      });
    recordResult({ questionId: q.id, correct: session.correct });
    settleMiss();
    saveSession(session);
    renderQuestion();
    if (moneyLoss && session.money > 0) animateMoneyLoss(moneyLoss);
    document.title = "作答解說｜金庫防爆特攻隊";
    window.scrollTo(0, 0);
    const modalDismiss = $("[data-wrong-answer-dismiss], [data-bankrupt-dismiss], [data-scene-action='dismiss-correct-modal']");
    if (modalDismiss) modalDismiss.focus({ preventScroll: true });
    else $("#main").focus({ preventScroll: true });
    if (getState().settings.fontLevel < 2 && isJobPaymentWrongAnswer())
      say(`錢包提醒，你的錢被騙走了。答錯扣了新台幣${moneyLoss}元。按知道了，查看解析。`);
    else if (isCallQuestion())
      say(branchStageSpeech(session));
    else if (getState().settings.fontLevel < 2)
      say(
        (session.correct ? "答對了！" : "沒關係，我們一起看懂它。") +
          (moneyLoss ? `答錯扣了新台幣${moneyLoss}元，目前還有新台幣${session.money}元。` : "") +
          (q.branchResponses?.[i]
            ? "你選的做法會怎樣？" + q.branchResponses[i]
            : "") +
          (session.correct ? q.explain : session.wrongActionReason || q.explain),
      );
  }
  function setChatDraft(value = "") {
    const question = session?.qs[session.index];
    if (!question || question.id !== "line-scam-1" || session.answered || chatReplyPending)
      return;
    chatDraft = String(value).slice(0, 500);
  }
  function sendChatMessage(message = "") {
    const question = session?.qs[session.index];
    if (
      !question ||
      question.id !== "line-scam-1" ||
      question.interaction !== "vote-link" ||
      session.answered ||
      session.complete ||
      chatReplyPending
    ) return;
    const choice = String(message || chatDraft).trim();
    const answerIndex = choice === "accept" || choice === "接受"
      ? 0
      : choice === "refuse" || choice === "拒絕"
        ? 1
        : -1;
    if (answerIndex < 0) {
      $(`[data-chat-input]`)?.focus({ preventScroll: true });
      return;
    }
    chatDraft = "";
    const text = answerIndex === 0
      ? "好啊，我幫你投票！我現在就點連結。"
      : "不好意思，我不認識你，不會幫忙投票，也不會點連結。";
    chatMessages.push({ direction: "outgoing", text });
    chatPendingAnswerIndex = answerIndex;
    chatReplyPending = true;
    renderQuestion({ suppressSpeech: true });
    const chatLog = $(".line-chat-conversation");
    if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
    const replySession = session;
    clearChatReplyTimer();
    chatReplyTimer = window.setTimeout(() => {
      chatReplyTimer = null;
      if (session !== replySession || session?.answered || session?.complete) return;
      answer(chatPendingAnswerIndex, { fromChatReply: true });
    }, 1000);
  }
  function next() {
    if (!session?.answered || session.complete) return;
    if (session.correct === false) {
      const bankruptcyDismissed = session.money === 0 && session.lastMoneyLoss > 0;
      if (bankruptcyDismissed ? !session.bankruptAcknowledged : !session.wrongAnswerAcknowledged)
        return;
    }
    if (session.level) {
      q1ResultModalVisible = false;
      finishLevel();
      return;
    }
    if (location.hash === "#explanation") location.hash = "#exercise";
    q1ResultModalVisible = false;
    clearJobBlockExplanationTimer();
    if (session.branchFlow) {
      const nextQuestion = session.nextId
        ? bank.find(
            (question) =>
              question.id === session.nextId &&
              question.branchScenario === session.branchScenario,
          )
        : null;
      if (nextQuestion) {
        session.qs.push(nextQuestion);
        session.index = session.qs.length - 1;
        session.answered = false;
        session.correct = undefined;
        session.selectedAnswer = null;
        session.nextId = null;
        session.lastMoneyLoss = 0;
        session.wrongAnswerAcknowledged = false;
        session.wrongActionPending = false;
        session.wrongActionReason = "";
        session.bankruptAcknowledged = session.money === 0;
        session.questionView = "read";
        session.readerOffset = 0;
        session.readerHistory = [];
        session.interactionStage = "branch-ringing";
        session.callStartedAt = null;
        session.declineCount = 0;
        session.declinedCall = false;
        branchCorrectModal = false;
        clearBranchRedialTimer();
        resetCallUi();
        saveSession(session);
        renderQuestion();
        window.scrollTo(0, 0);
        $("#main").focus({ preventScroll: true });
      } else {
        const finalStep = session.branchPath.at(-1);
        const finalQuestion = bank.find((question) => question.id === finalStep?.questionId);
        recordScenarioResult({
          scenarioId: session.branchScenario,
          path: session.branchPath,
          endingId: finalQuestion?.endingIds?.[finalStep?.optionIndex],
          score: session.score,
          maxScore: session.branchPath.length,
          completedAt: Date.now(),
        });
        session.complete = true;
        saveSession(session);
        refresh();
        window.scrollTo(0, 0);
        $("#main").focus({ preventScroll: true });
        say("你完成了，真棒！");
      }
      return;
    }
    if (session.index + 1 < session.qs.length) {
      session.index++;
      session.shopState = null;
      session.answered = false;
      session.correct = undefined;
      session.lastMoneyLoss = 0;
      session.wrongAnswerAcknowledged = false;
      session.wrongActionPending = false;
      session.wrongActionReason = "";
      session.bankruptAcknowledged = session.money === 0;
      session.interactionStage = session.randomPractice && session.qs[session.index]?.branchScenario ? "branch-ringing" : "chat";
      session.declineCount = 0;
      session.declinedCall = false;
      branchCorrectModal = false;
      resetCallUi();
      if (session.interactionStage === "branch-ringing") phoneRingtone.prepare();
      clearCallIncomingTimer();
      session.callStartedAt = null;
      session.sentMessage = "";
      session.questionView = "read";
      session.readerOffset = 0;
      session.readerHistory = [];
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $("#main").focus({ preventScroll: true });
      } else {
        session.complete = true;
        saveSession(session);
        refresh();
      window.scrollTo(0, 0);
      $("#main").focus({ preventScroll: true });
      say("你完成了，真棒！");
    }
  }
  function renderResults() {
    $("#quizBody").innerHTML = `${renderMoneyBar(session, "branch-result-money")}${completionCard(session)}`;
  }
  function animateMoneyLoss(amount) {
    const imageRow = $(".wrong-answer-image-row");
    const flightLabel = imageRow?.querySelector("[data-money-flight]");
    if (flightLabel) {
      flightLabel.textContent = `💸 −NT$${amount}`;
      return;
    }
    const wallet = $(".bankrupt-dialog") || $(".branch-money");
    if (!wallet) return;
    const animation = document.createElement("span");
    animation.className = "money-flight";
    animation.setAttribute("aria-hidden", "true");
    animation.textContent = `💸 −NT$${amount}`;
    wallet.append(animation);
    animation.addEventListener("animationend", () => animation.remove(), {
      once: true,
    });
    window.setTimeout(() => animation.remove(), 1400);
  }
  function dismissBankruptcy() {
    if (!session || session.money !== 0) return;
    if (session.level) {
      const themeId = session.levelTheme;
      if (session.replay) {
        noteLevelReplay(themeId, session.level);
        closeQuiz(`levels-${themeId}`);
        return;
      }
      resetLevels(themeId, "bankrupt");
      closeQuiz(`levels-${themeId}`);
      return;
    }
    closeQuiz("home");
  }
  function dismissWrongAnswer() {
    if (!session || session.wrongAnswerAcknowledged || !(session.wrongActionPending || (session.answered && session.correct === false)))
      return;
    session.wrongAnswerAcknowledged = true;
    saveSession(session);
    if (isQ1WrongAnswer() || isJobPaymentWrongAnswer()) {
      q1ResultModalVisible = false;
      location.hash = "#explanation";
      refresh();
      window.scrollTo(0, 0);
      $("#main")?.focus({ preventScroll: true });
      return;
    }
    $(`[data-wrong-answer-modal]`)?.remove();
    const explanation = $("#quizBody .wrong-answer-explanation");
    if (explanation) {
      explanation.setAttribute("tabindex", "-1");
      explanation.focus({ preventScroll: true });
    }
  }
  function sceneAction(action) {
    if (!session || session.complete) return;
    const question = session.qs[session.index];
    if (isJobBlockAnswer() && action === "dismiss-job-block-explanation" && session.blockExplanationVisible) {
      session.blockExplanationVisible = false;
      session.blockExplanationDismissed = true;
      saveSession(session);
      renderQuestion();
      $("[data-scene-action='reopen-job-block-explanation']")?.focus({ preventScroll: true });
      return;
    }
    if (isJobBlockAnswer() && action === "reopen-job-block-explanation" && session.blockExplanationDismissed) {
      session.blockExplanationVisible = true;
      session.blockExplanationDismissed = false;
      saveSession(session);
      renderQuestion();
      $("[data-job-block-explanation]")?.focus({ preventScroll: true });
      return;
    }
    if (action === "dismiss-correct-modal" && isCallQuestion() && session.answered && branchCorrectModal) {
      branchCorrectModal = false;
      renderQuestion({ suppressSpeech: true });
      const panel = $(".call-sim-panel");
      panel?.setAttribute("tabindex", "-1");
      panel?.focus({ preventScroll: true });
      return;
    }
    if (session.answered) return;
    if (action === "toggle-captions" && isBranchInCall()) {
      captionsOn = !captionsOn;
      saveCaptionsPref();
      renderQuestion({ suppressSpeech: true });
      $("[data-scene-action='toggle-captions']")?.focus({ preventScroll: true });
      return;
    }
    if (action === "decline-branch-call" && isBranchRinging() && branchRedialTimer === null) {
      // Declining once: the caller rings again. Declining twice: a safe choice, counted as correct.
      phoneRingtone.stop();
      phoneRingtone.playDecline();
      stopSpeech();
      session.declineCount = (session.declineCount ?? 0) + 1;
      if (session.declineCount >= 2) {
        session.declinedCall = true;
        answer(question.answer);
        return;
      }
      saveSession(session);
      branchRedialTimer = window.setTimeout(() => {
        branchRedialTimer = null;
        if (isBranchRinging()) renderQuestion();
      }, 2800);
      renderQuestion({ suppressSpeech: true });
      return;
    }
    if (action.startsWith("call-voice-") && isBranchInCall()) {
      const language = action.slice("call-voice-".length);
      if (language !== "replay") setSpeechLanguage(language);
      const pressed = getState().settings.speechLanguage;
      document.querySelectorAll(".call-voice-button[data-scene-action^='call-voice-']").forEach((button) => {
        if (!button.classList.contains("is-replay"))
          button.setAttribute("aria-pressed", String(button.dataset.sceneAction === `call-voice-${pressed}`));
      });
      say(branchCallSpeech(question), true);
      return;
    }
    if (action.startsWith("phone-") && isBranchInCall()) {
      phoneAction(action, question);
      return;
    }
    if (action === "branch-hangup" && isBranchInCall()) {
      if (callUi.view !== "keys") {
        callUi.view = "keys";
        renderQuestion({ suppressSpeech: true });
      }
      const hint = $("[data-call-choice-hint]");
      if (hint) hint.hidden = false;
      $(".call-choices")?.scrollIntoView?.({ block: "center", behavior: "smooth" });
      $(".call-choice")?.focus({ preventScroll: true });
      return;
    }
    if (action === "answer-branch-call" && isBranchRinging() && branchRedialTimer === null) {
      phoneRingtone.stop();
      session.interactionStage = "chat";
      session.callStartedAt = Date.now();
      saveSession(session);
      renderQuestion();
      const panel = $(".call-sim-panel");
      panel?.setAttribute("tabindex", "-1");
      panel?.focus({ preventScroll: true });
      return;
    }
    if (!question || !["vote-link", "support-call", "job-offer"].includes(question.interaction))
      return;
    if (action === "open-fake-site") {
      session.interactionStage = "fake-site";
      answer(0);
    } else if (action === "prepare-safe-reply") {
      session.interactionStage = "compose";
      saveSession(session);
      renderQuestion();
      $("[data-scene-action='send-safe-reply']")?.focus({ preventScroll: true });
    } else if (action === "submit-phishing") answer(0);
    else if (action === "send-safe-reply") sendChatMessage("不了謝謝");
    else if (action === "answer-call" && question.interaction === "support-call" && session.interactionStage === "call-incoming") {
      callRingtone.stop();
      session.interactionStage = "call-result-risk";
      answer(0);
    } else if (action === "decline-call" && question.interaction === "support-call" && session.interactionStage === "call-incoming") {
      callRingtone.stop();
      callRingtone.playDecline();
      session.interactionStage = session.callCount >= 2 ? "call-final-declined" : "call-declined";
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(".support-call-missed-call:last-child")?.focus({ preventScroll: true });
    } else if (action === "continue-support-call" && question.interaction === "support-call" && ["call-ended", "call-active", "call-declined"].includes(session.interactionStage)) {
      session.interactionStage = session.interactionStage === "call-declined" ? "call-followup-missed" : session.interactionStage === "call-ended" ? "call-followup-declined" : "call-followup";
      saveSession(session);
      renderQuestion();
      $(session.interactionStage === "call-followup" ? "[data-scene-action='start-screen-share']" : "[data-answer='1']")?.focus({ preventScroll: true });
    } else if (["toggle-mute", "toggle-video", "toggle-speaker"].includes(action) && question.interaction === "support-call" && ["call-active", "call-followup"].includes(session.interactionStage)) {
      const control = action.replace("toggle-", "");
      session.callControls ||= { mute: false, video: false, speaker: false };
      session.callControls[control] = !session.callControls[control];
      renderQuestion();
      $(`[data-scene-action="${action}"]`)?.focus({ preventScroll: true });
    } else if (action === "start-screen-share" && question.interaction === "support-call" && ["call-followup", "call-followup-declined", "call-followup-missed"].includes(session.interactionStage)) {
      session.interactionStage = "screen-share";
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(`[data-scene-action="stop-screen-share"]`)?.focus({ preventScroll: true });
    } else if (action === "hangup-call" && question.interaction === "support-call" && ["call-active", "call-followup"].includes(session.interactionStage)) {
      session.interactionStage = "call-ended";
      session.callStartedAt = null;
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(`[data-scene-action="continue-support-call"]`)?.focus({ preventScroll: true });
    } else if (["start-hangup", "confirm-hangup"].includes(action) && question.interaction === "support-call") {
      answer(1);
    } else if (action === "stop-screen-share" && question.interaction === "support-call") {
      answer(0);
    } else if (action === "join-job-chat" && question.interaction === "job-offer" && session.interactionStage === "chat") {
      session.interactionStage = "job-contact";
      session.jobReplyMessageCount = 1;
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(`[data-scene-action="open-job-payment"]`)?.focus({ preventScroll: true });
      playJobIncomingSound();
    } else if (action === "open-job-payment" && question.interaction === "job-offer" && session.interactionStage === "job-contact" && session.jobReplyMessageCount === 2) {
      session.interactionStage = "job-payment";
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(`[data-scene-action="simulate-job-payment"]`)?.focus({ preventScroll: true });
    } else if (action === "return-to-job-chat" && question.interaction === "job-offer" && session.interactionStage === "job-payment") {
      session.interactionStage = "job-contact";
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(`[data-scene-action="open-job-payment"]`)?.focus({ preventScroll: true });
    } else if (action === "simulate-job-payment" && question.interaction === "job-offer" && session.interactionStage === "job-payment") {
      session.interactionStage = "job-payment-warning";
      answer(0);
    } else if (["refuse-job-payment", "cancel-job-payment"].includes(action) && question.interaction === "job-offer" && ["job-payment", "job-payment-warning"].includes(session.interactionStage)) {
      session.interactionStage = "job-block-ready";
      session.jobMenuNotice = "你已拒付並退出模擬付款頁；接著請在聊天室選單按「封鎖」。";
      saveSession(session);
      renderQuestion();
      window.scrollTo(0, 0);
      $(`[data-scene-action="open-job-menu"]`)?.focus({ preventScroll: true });
    } else if (action === "open-job-menu" && question.interaction === "job-offer" && ["job-contact", "job-block-ready"].includes(session.interactionStage)) {
      session.jobMenuReturnStage = session.interactionStage;
      session.interactionStage = "job-menu";
      saveSession(session);
      renderQuestion();
      $(".line-chat-device, .line-job-menu-stage")?.scrollIntoView({ block: "start" });
      $(`[data-scene-action="job-menu-mute"]`)?.focus({ preventScroll: true });
    } else if (action === "close-job-menu" && question.interaction === "job-offer" && session.interactionStage === "job-menu") {
      session.interactionStage = session.jobMenuReturnStage === "job-contact" ? "job-contact" : "job-block-ready";
      session.jobMenuReturnStage = null;
      saveSession(session);
      renderQuestion();
      $(`[data-scene-action="open-job-menu"]`)?.focus({ preventScroll: true });
    } else if (["job-menu-mute", "job-menu-recommend", "job-menu-invite"].includes(action) && question.interaction === "job-offer" && session.interactionStage === "job-menu") {
      if (action === "job-menu-mute") {
        session.interactionStage = session.jobMenuReturnStage === "job-contact" ? "job-contact" : "job-block-ready";
        session.jobMenuReturnStage = null;
        session.jobNotificationsMuted = true;
        session.jobReminderMessageCount = 1;
        session.jobMenuNotice = "已模擬關閉通知；沒有扣錢，也不代表已受騙。對方仍可能傳訊或來電；如要停止聯絡，請再從選單選「封鎖」。";
        saveSession(session);
        renderQuestion({ suppressSpeech: true });
        window.scrollTo(0, 0);
        $(`[data-scene-action="open-job-menu"]`)?.focus({ preventScroll: true });
        return;
      }
      const actionName = {
        "job-menu-mute": "關閉通知",
        "job-menu-recommend": "推薦",
        "job-menu-invite": "邀請",
      }[action];
      session.interactionStage = "job-block-ready";
      session.jobMenuReturnStage = null;
      answer(0, { wrongReason: `「${actionName}」不會封鎖對方，詐騙帳號仍可繼續聯絡你；應選「封鎖」完成處理。` });
    } else if (action === "confirm-job-block" && question.interaction === "job-offer" && session.interactionStage === "job-menu") {
      session.interactionStage = "job-blocked";
      session.sentMessage = "";
      session.blockExplanationPending = true;
      session.blockExplanationVisible = false;
      session.blockExplanationDismissed = false;
      answer(1);
    }
  }
  // Stop sounds and timers when another page is shown; the session stays so the user can come back.
  function pause() {
    if (embeddedShop) { embeddedShop.destroy(); embeddedShop = null; }
    stopSpeech();
    clearJobReminderFollowupTimer();
    clearJobReplyFollowupTimer();
    clearBranchRedialTimer();
    phoneRingtone.stop();
    callRingtone.stop();
    clearJobBlockExplanationTimer();
    clearCallIncomingTimer();
    clearCallResultTimer();
    if (callClockTimer !== null) {
      window.clearInterval(callClockTimer);
      callClockTimer = null;
    }
    document.body.classList.remove("support-call-screen-open");
    document.body.classList.remove("support-call-chat-open");
    document.body.classList.remove("line-job-menu-open");
  }
  function closeQuiz(destination = "practice") {
    if (embeddedShop) { embeddedShop.destroy(); embeddedShop = null; }
    stopSpeech();
    clearJobReminderFollowupTimer();
    clearJobReplyFollowupTimer();
    clearBranchRedialTimer();
    resetCallUi();
    branchCorrectModal = false;
    phoneRingtone.stop();
    clearJobBlockExplanationTimer();
    clearCallIncomingTimer();
    clearCallResultTimer();
    callRingtone.stop();
    resetChatComposer();
    document.body.classList.remove("support-call-screen-open");
    document.body.classList.remove("support-call-chat-open");
    document.body.classList.remove("line-job-menu-open");
    session = null;
    saveSession(null);
    location.hash = destination;
  }
  function canShowJobBlockExplanation() {
    return isJobBlockAnswer() && session.blockExplanationVisible === true;
  }
  function canShowQ1WrongExplanation() {
    return isQ1WrongAnswer() && session.wrongAnswerAcknowledged === true;
  }
  function canShowJobPaymentWrongExplanation() {
    return isJobPaymentWrongAnswer() && session.wrongAnswerAcknowledged === true;
  }
  function canShowExplanation() {
    return canShowJobBlockExplanation() || canShowQ1WrongExplanation() || canShowJobPaymentWrongExplanation();
  }
  function render() {
    if (location.hash === "#explanation" && canShowQ1WrongExplanation()) {
      const question = session.qs[session.index];
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${renderQ1WrongExplanationPage(question)}`;
    } else if (location.hash === "#explanation" && canShowJobPaymentWrongExplanation()) {
      const question = session.qs[session.index];
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${feedback(question, false)}`;
    } else if (location.hash === "#explanation" && canShowJobBlockExplanation()) {
      const question = session.qs[session.index];
      $("#quizBody").innerHTML = `${renderMoneyBar(session, "quiz-money")}${renderJobBlockExplanationPage(question)}`;
    } else if (session?.complete) renderResults();
    else if (session) renderQuestion();
  }
  function read() {
    if (isSpeaking()) {
      stopSpeech();
      return;
    }
    const question = session?.qs[session.index];
    if (!question) return;
    if (isCallQuestion()) {
      say(branchStageSpeech(session, { declined: isBranchRinging() && branchRedialTimer !== null }), true);
      return;
    }
    const stageSpeech = jobStageSpeech() || supportCallStageSpeech(question);
    if (stageSpeech) {
      say(stageSpeech, true);
      return;
    }
    if (getState().settings.fontLevel >= 2) {
      const liveChatSpeech =
        !session.answered &&
        session.interactionStage === "chat" &&
        ["vote-link", "support-call"].includes(question.interaction)
          ? question.interaction === "vote-link"
            ? `模擬聊天室收到訊息：${question.text}。看完訊息後，請選擇「接受」或「拒絕」，再按傳送。`
            : `模擬 LINE 語音來電，對方說：${question.text}。你會怎麼處理這通來電？${compactOptions[question.id].map((option, index) => `${index + 1}，${option}`).join("。")}`
          : "";
      const text = liveChatSpeech || (!session.answered && session.interactionStage === "hangup"
        ? "模擬來電仍在通話中。按下掛斷電話，結束這通可疑來電。這只是練習，不會撥打或接聽真實電話。"
        : !session.answered && session.interactionStage === "screen-share"
          ? "你被騙了！這是螢幕共享情境模擬，沒有分享手機畫面。不要讓假客服看到驗證碼或金融操作。"
          : !session.answered && session.interactionStage === "compose"
            ? "訊息框已填入：不了謝謝。按傳送後，請封鎖陌生帳號，並自行向 LINE 官方查證。"
            : !session.answered && session.interactionStage === "fake-site"
              ? "你被騙了！這是假網站模擬。不要輸入手機號碼或簡訊驗證碼。"
              : session.questionView === "choose" && !session.answered
          ? compactOptions[question.id]
              .map((o, i) => i + 1 + "，" + o)
              .join("。")
          : document.querySelector(".reading-copy")?.textContent);
      if (text) say(text, true);
      return;
    }
    if (session.answered)
      say(
        "安全的做法。" +
          question.options[question.answer] +
          "。" +
          (question.branchResponses?.[session.selectedAnswer]
            ? "你選的做法會怎樣？" +
              question.branchResponses[session.selectedAnswer] +
              "。"
            : "") +
          question.explain,
        true,
      );
    else if (session.interactionStage === "hangup")
      say("模擬來電仍在通話中。按下掛斷電話，結束這通可疑來電。這只是練習，不會撥打或接聽真實電話。", true);
    else if (session.interactionStage === "screen-share")
      say("你被騙了！這是螢幕共享情境模擬，沒有分享手機畫面。不要讓假客服看到驗證碼或金融操作。", true);
    else if (session.interactionStage === "compose")
      say("訊息框已填入：不了謝謝。按傳送後，請封鎖陌生帳號，並自行向 LINE 官方查證。", true);
    else if (session.interactionStage === "fake-site")
      say("你被騙了！這是假網站模擬。不要輸入手機號碼或簡訊驗證碼。", true);
    else if (question.interaction === "vote-link")
      say(`${question.title}。${question.text}。看完訊息後，請選擇「接受」或「拒絕」，再按傳送。`, true);
    else
      say(
        jobStageSpeech() ||
          question.title +
            "。" +
            question.text +
            "。你會怎麼做？" +
            question.options
              .map((text, index) => index + 1 + "，" + text)
              .join("。"),
        true,
      );
  }
  function reader(action) {
    if (!session || session.complete) return;
    stopSpeech();
    if (action === "back") {
      session.questionView = "read";
      session.readerOffset = 0;
      session.readerHistory = [];
    } else if (action === "previous") {
      if (!session.readerHistory?.length) return;
      session.readerOffset = session.readerHistory.pop();
    } else if (session.readerFinished) {
      if (session.answered) {
        next();
        return;
      }
      session.questionView = "choose";
    } else {
      session.readerHistory ||= [];
      session.readerHistory.push(session.readerOffset || 0);
      session.readerOffset = session.readerEnd;
    }
    saveSession(session);
    renderQuestion();
    window.scrollTo(0, 0);
    $("#main").focus({ preventScroll: true });
  }
  let lastViewport = `${window.innerWidth}:${window.innerHeight}`;
  function reflow(event) {
    const size = `${window.innerWidth}:${window.innerHeight}`;
    if (event?.type !== "vault:text-size-changed" && size === lastViewport)
      return;
    lastViewport = size;
    if (["#exercise", "#explanation"].includes(location.hash) && session && !session.complete)
      render();
  }
  window.addEventListener("vault:text-size-changed", reflow);
  window.addEventListener("resize", reflow);
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#exercise") {
      callRingtone.stop();
      callRingtone.stopDecline();
      clearCallIncomingTimer();
    }
  });
  window.addEventListener("pagehide", () => {
    callRingtone.stop();
    callRingtone.stopDecline();
  });
  window.visualViewport?.addEventListener("resize", reflow);
  return {
    reader,
    start,
    answer,
    setChatDraft,
    sendChatMessage,
    sceneAction,
    startLevel,
    leaveLevel,
    pause,
    next,
    dismissWrongAnswer,
    dismissBankruptcy,
    close: closeQuiz,
    read,
    render,
    canShowJobBlockExplanation,
    canShowExplanation,
    getSession: () => session,
  };
}
