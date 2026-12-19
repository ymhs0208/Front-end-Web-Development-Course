import { pageNarration } from "./page-narration.js?v=20261219-wallet";
import { $ } from "../core/dom.js?v=20261212";
import { getState, updateSettings } from "../core/store.js?v=nav-3";
import { toast } from "../components/notifications.js?v=nav-3";
import { createTaiwaneseSpeech } from "./taiwanese-tts.js?v=nav-3";
import { createHakkaSpeech } from "./hakka-tts.js?v=nav-3";
function updateReadButton(state) {
  if (typeof document?.querySelectorAll !== "function") return;
  document.querySelectorAll("[data-read], [data-demo-read], #pageReadBtn").forEach((button) => {
    const pageButton = button.id === "pageReadBtn";
    button.textContent =
      state === "loading"
        ? pageButton
          ? "準備中"
          : "語音準備中"
        : state === "ready"
          ? pageButton
            ? "播放"
            : "播放語音"
          : state === "playing"
            ? pageButton
              ? "停止"
              : "停止朗讀"
            : pageButton
              ? "朗讀"
              : button.dataset.idleLabel || "唸給我聽";
    button.setAttribute(
      "aria-label",
      state === "loading"
        ? "語音準備中，按一下取消"
        : pageButton
          ? {
              idle: "朗讀目前頁面",
              ready: "播放目前頁面語音",
              playing: "停止朗讀目前頁面",
            }[state] || "朗讀目前頁面"
          : button.textContent,
    );
    button.setAttribute(
      "aria-pressed",
      String(state === "playing" || state === "loading"),
    );
    button.setAttribute("aria-busy", String(state === "loading"));
    button.classList.toggle("is-speech-loading", state === "loading");
    button.classList.toggle("is-speech-playing", state === "playing");
  });
}
// Online voices take a few seconds: say so if the wait is noticeable.
let waitTimer = null;
let lastWaitToast = 0;
function remoteState(label) {
  return (value) => {
    updateReadButton(value);
    if (waitTimer !== null) {
      clearTimeout(waitTimer);
      waitTimer = null;
    }
    if (value === "loading")
      waitTimer = setTimeout(() => {
        waitTimer = null;
        // Say it once per reading, not again for every later piece.
        if (Date.now() - lastWaitToast < 20000) return;
        lastWaitToast = Date.now();
        toast(`${label}語音準備中，大約要等幾秒，請稍候。再按一次按鈕可以取消。`);
      }, 1500);
  };
}
// When the online 台語／客語 voice fails, offer to read the same text in 國語 once
// (the saved language does not change), so the user is never left without sound.
let lastRemoteText = "";
function closeSpeechFallback() {
  document.querySelector("#speechFallback")?.remove();
}
function remoteError(label) {
  return (message) => {
    closeSpeechFallback();
    // "準備好了，請再按一次" is the browser's autoplay rule, not a failure.
    if (!lastRemoteText || !("speechSynthesis" in window) || message.includes("準備好了")) {
      toast(message);
      return;
    }
    const text = lastRemoteText;
    const box = document.createElement("div");
    box.id = "speechFallback";
    box.className = "speech-fallback";
    box.setAttribute("role", "alert");
    box.innerHTML = `<p></p><div class="speech-fallback-actions"><button type="button" class="primary" data-speech-fallback="mandarin">改用國語唸這段</button><button type="button" class="secondary" data-speech-fallback="close">關閉</button></div>`;
    box.querySelector("p").textContent = `${label}語音暫時無法使用。${message}`;
    box.addEventListener("click", (event) => {
      const action = event.target.closest("[data-speech-fallback]")?.dataset.speechFallback;
      if (!action) return;
      closeSpeechFallback();
      if (action === "mandarin") speakMandarin(text, true);
    });
    document.body.append(box);
    box.querySelector("button")?.focus({ preventScroll: true });
  };
}
const taiwanese = createTaiwaneseSpeech({
  onState: remoteState("台語"),
  onError: remoteError("台語"),
});
const hakka = createHakkaSpeech({ onState: remoteState("客語"), onError: remoteError("客語") });
let speechGeneration = 0;
// A recorded voice file (the phone-call lines in 國語). It shares the read buttons and
// stopSpeech() with synthesized speech; if the file cannot play, the same text is synthesized.
let recording = null;
export function playRecording(src, { fallbackText = "", onEnd } = {}) {
  stopSpeech();
  if (typeof Audio === "undefined") {
    if (fallbackText) speakMandarin(fallbackText, true);
    return;
  }
  const token = speechGeneration;
  const audio = new Audio(src);
  recording = audio;
  const finish = () => {
    if (token !== speechGeneration) return;
    recording = null;
    updateReadButton("idle");
    onEnd?.();
  };
  const fail = () => {
    if (token !== speechGeneration) return;
    recording = null;
    if (fallbackText) speakMandarin(fallbackText, true);
    else updateReadButton("idle");
  };
  audio.addEventListener("playing", () => {
    if (token === speechGeneration) updateReadButton("playing");
  });
  audio.addEventListener("ended", finish);
  audio.addEventListener("error", fail);
  updateReadButton("loading");
  audio.play()?.catch?.((error) => {
    if (token !== speechGeneration) return;
    // Blocked autoplay (e.g. after a page refresh): wait for the user to press 再聽一次.
    if (error?.name === "NotAllowedError") {
      recording = null;
      updateReadButton("idle");
    } else fail();
  });
}
export function isSpeaking() {
  return (
    (recording !== null && !recording.paused) ||
    taiwanese.isActive() ||
    hakka.isActive() ||
    ("speechSynthesis" in window && speechSynthesis.speaking)
  );
}
export function say(text, force = false) {
  stopSpeech();
  if (!getState().settings.voice && !force) return;
  closeSpeechFallback();
  if (getState().settings.speechLanguage === "taigi") {
    lastRemoteText = text;
    void taiwanese.speak(text);
    return;
  }
  if (getState().settings.speechLanguage === "hakka") {
    lastRemoteText = text;
    void hakka.speak(text);
    return;
  }
  speakMandarin(text, force);
}
function speakMandarin(text, force) {
  if (!("speechSynthesis" in window)) {
    if (force) toast("此瀏覽器不支援國語朗讀，可改選台語或客語。");
    return;
  }
  const token = speechGeneration;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-TW";
  u.rate = 0.85;
  u.onstart = () => {
    if (token === speechGeneration) updateReadButton("playing");
  };
  u.onend = u.onerror = () => {
    if (token === speechGeneration) updateReadButton("idle");
  };
  speechSynthesis.speak(u);
}
function applySettings() {
  const data = getState();
  document.body.classList.toggle("large", data.settings.large);
  document.body.dataset.textSize = String(data.settings.fontLevel);
  $("#fontSizeSelect").value = String(data.settings.fontLevel);
  $("#voiceSelect").value = data.settings.voice
    ? data.settings.speechLanguage
    : "off";
}
// Used by the simulated phone call to switch Mandarin / Taiwanese / Hakka.
export function setSpeechLanguage(language) {
  if (!["mandarin", "taigi", "hakka"].includes(language)) return;
  stopSpeech();
  updateSettings({ voice: getState().settings.voice, speechLanguage: language });
  applySettings();
  if (language !== "mandarin") noteExternalSpeech(language);
}
export function stopSpeech() {
  speechGeneration++;
  if (recording) {
    recording.pause();
    recording = null;
  }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  taiwanese.stop();
  hakka.stop();
  updateReadButton("idle");
}
// Tell once per visit that 台語／客語 use an online service (text only, no answers).
let externalSpeechNoted = false;
function noteExternalSpeech(language) {
  if (externalSpeechNoted) return;
  externalSpeechNoted = true;
  toast(`${language === "taigi" ? "台語" : "客語"}朗讀要連網路：要唸的文字會送到外部語音服務產生聲音，不會送出你的作答紀錄。`);
}
export function initAccessibility() {
  $("#pageReadBtn").onclick = () => {
    if (isSpeaking()) return stopSpeech();
    // Reuse the current scene's reader, including the shop inside a mixed round.
    const sceneReader = $(".exercise-shell :is([data-read], [data-shop-action='read'])");
    if (sceneReader) sceneReader.click();
    else say(pageNarration(location.hash, $("#main")), true);
  };
  $("#fontSizeSelect").onchange = (event) => {
    stopSpeech();
    updateSettings({ fontLevel: Number(event.target.value) });
    applySettings();
    window.dispatchEvent(new Event("vault:text-size-changed"));
  };
  $("#voiceSelect").onchange = (event) => {
    stopSpeech();
    const language = event.target.value;
    updateSettings(
      language === "off"
        ? { voice: false }
        : { voice: true, speechLanguage: language },
    );
    applySettings();
    if (language === "taigi" || language === "hakka") noteExternalSpeech(language);
    if (language !== "off") {
      if (document.querySelector("[data-read]"))
        document.querySelector("[data-read]").click();
      else
        say(
          language === "taigi"
            ? "台語自動朗讀已開啟，咱做伙來學防詐騙。"
            : language === "hakka"
              ? "客語自動朗讀已開啟。請小心詐騙。"
              : "國語自動朗讀已開啟。點選情境練習，就可以開始學習。",
        );
    }
  };
  window.addEventListener("pagehide", stopSpeech);
  applySettings();
}
