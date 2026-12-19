// Plays a short "HEE HEE" the moment a wrong-answer (or out-of-money) wallet popup appears.
// Popups are re-rendered with the page, so the sound plays only when one opens, not on every re-render.
const SOUND_URL = new URL("../../assets/wrong-hee-hee.mp3", import.meta.url).href;
export const WRONG_POPUP_SELECTOR = "[data-wrong-answer-modal], [data-bankrupt-modal]";

export function createWrongAnswerSound({ AudioConstructor = globalThis.window?.Audio || globalThis.Audio, volume = 0.6 } = {}) {
  let audio = null;
  let open = false;
  function play() {
    if (typeof AudioConstructor !== "function") return;
    try {
      if (!audio) {
        audio = new AudioConstructor(SOUND_URL);
        audio.preload = "auto";
        audio.volume = volume;
      }
      try { audio.currentTime = 0; } catch {}
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {}
  }
  // Call with whether a wrong-answer popup is on screen now; returns true when it played.
  function sync(popupOpen) {
    const opened = popupOpen && !open;
    open = popupOpen;
    if (opened) play();
    return opened;
  }
  return { sync };
}

export function initWrongAnswerSound(root = document) {
  const sound = createWrongAnswerSound();
  const check = () => sound.sync(Boolean(root.querySelector(WRONG_POPUP_SELECTOR)));
  new MutationObserver(check).observe(root.body || root, { childList: true, subtree: true });
  check();
  return sound;
}
