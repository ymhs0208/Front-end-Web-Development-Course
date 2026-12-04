import { pageNarration } from "./page-narration.js?v=clear-verdict";
import { $ } from "../core/dom.js?v=nav-3";
import { getState, updateSettings } from "../core/store.js?v=nav-3";
import { toast } from "../components/notifications.js?v=nav-3";
import { createTaiwaneseSpeech } from "./taiwanese-tts.js?v=nav-3";
import { createHakkaSpeech } from "./hakka-tts.js?v=nav-3";
function updateReadButton(state) {
  if (typeof document?.querySelectorAll !== "function") return;
  document.querySelectorAll("[data-read], #pageReadBtn").forEach((button) => {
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
const taiwanese = createTaiwaneseSpeech({
  onState: remoteState("台語"),
  onError: toast,
});
const hakka = createHakkaSpeech({ onState: remoteState("客語"), onError: toast });
let speechGeneration = 0;
export function isSpeaking() {
  return (
    taiwanese.isActive() ||
    hakka.isActive() ||
    ("speechSynthesis" in window && speechSynthesis.speaking)
  );
}
export function say(text, force = false) {
  stopSpeech();
  if (!getState().settings.voice && !force) return;
  if (getState().settings.speechLanguage === "taigi") {
    void taiwanese.speak(text);
    return;
  }
  if (getState().settings.speechLanguage === "hakka") {
    void hakka.speak(text);
    return;
  }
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
}
export function stopSpeech() {
  speechGeneration++;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  taiwanese.stop();
  hakka.stop();
  updateReadButton("idle");
}
export function initAccessibility() {
  $("#pageReadBtn").onclick = () => {
    if (isSpeaking()) stopSpeech();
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
