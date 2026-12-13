import { mutedCalls } from "./comfort.js";
const RINGTONE_URL = new URL("../../assets/lineapp_ring_16k.mp3", import.meta.url).href;
const DECLINE_URL = new URL("../../assets/lineapp_end_16k.wav", import.meta.url).href;

function getAudioConstructor() {
  return globalThis.window?.Audio || globalThis.Audio || null;
}

function createAudio(url, loop) {
  const AudioConstructor = getAudioConstructor();
  if (!AudioConstructor) return null;
  try {
    const audio = new AudioConstructor(url);
    audio.src = url;
    audio.preload = "auto";
    audio.loop = loop;
    audio.volume = 0.45;
    return audio;
  } catch {
    return null;
  }
}

function safelyPlay(audio) {
  if (!audio) return;
  try {
    const result = audio.play();
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch {}
}

function safelyStop(audio) {
  if (!audio) return;
  try { audio.pause(); } catch {}
  try { audio.currentTime = 0; } catch {}
}

export function createCallRingtone() {
  let ringtone = null;
  let declineSound = null;
  let active = false;

  function ensureAudio() {
    if (ringtone && declineSound) return true;
    ringtone = createAudio(RINGTONE_URL, true);
    declineSound = createAudio(DECLINE_URL, false);
    return Boolean(ringtone && declineSound);
  }

  function prepare() {
    if (mutedCalls()) return;
    if (!ensureAudio()) return;
    for (const audio of [ringtone, declineSound]) {
      try { audio.load?.(); } catch {}
    }
  }

  function start() {
    if (mutedCalls()) return;
    if (active || !ensureAudio()) return;
    active = true;
    try { ringtone.currentTime = 0; } catch {}
    safelyPlay(ringtone);
  }

  function stop() {
    active = false;
    safelyStop(ringtone);
  }

  function playDecline() {
    if (mutedCalls()) return;
    if (!ensureAudio()) return;
    safelyStop(declineSound);
    safelyPlay(declineSound);
  }

  function stopDecline() {
    safelyStop(declineSound);
  }

  return { prepare, start, stop, playDecline, stopDecline };
}

// Phone ringtone for the familiar-caller branch (no LINE sounds).
// Plays assets/phone-ring.m4a (the ringtone file supplied for the project); otherwise falls back to a
// short marimba-style pattern synthesized with Web Audio.
const PHONE_RING_URL = new URL("../../assets/phone-ring.m4a", import.meta.url).href;

export function createPhoneRingtone() {
  let context = null;
  let loopTimer = null;
  let active = false;
  let fileAudio = null;
  let fileFailed = false;

  function getContext() {
    if (context) return context;
    const AudioContextClass = globalThis.window?.AudioContext || globalThis.window?.webkitAudioContext;
    if (!AudioContextClass) return null;
    try { context = new AudioContextClass(); } catch { context = null; }
    return context;
  }

  function note(start, frequency, duration = 0.32, volume = 0.16) {
    const ctx = getContext();
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    gain.connect(ctx.destination);
    for (const [ratio, level] of [[1, 1], [4, 0.18]]) {
      const oscillator = ctx.createOscillator();
      const partial = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency * ratio;
      partial.gain.value = level;
      oscillator.connect(partial).connect(gain);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    }
  }

  function synthPhrase() {
    const ctx = getContext();
    if (!ctx || !active) return;
    const t = ctx.currentTime + 0.03;
    const pattern = [784, 1047, 1319, 1047, 1175, 1568, 1319, 1047];
    pattern.forEach((frequency, index) => note(t + index * 0.16, frequency));
  }

  function startSynth() {
    const ctx = getContext();
    if (!ctx || !active) return;
    try { ctx.resume?.(); } catch {}
    synthPhrase();
    loopTimer = globalThis.window.setInterval(synthPhrase, 2200);
  }

  function getFileAudio() {
    if (fileAudio || fileFailed) return fileAudio;
    const AudioConstructor = getAudioConstructor();
    if (!AudioConstructor) { fileFailed = true; return null; }
    try {
      fileAudio = new AudioConstructor(PHONE_RING_URL);
      fileAudio.loop = true;
      fileAudio.volume = 0.45;
      fileAudio.preload = "auto";
      fileAudio.addEventListener?.("error", () => {
        fileFailed = true;
        fileAudio = null;
        if (active && loopTimer === null) startSynth();
      });
    } catch {
      fileFailed = true;
      fileAudio = null;
    }
    return fileAudio;
  }

  function prepare() {
    if (mutedCalls()) return;
    getFileAudio();
    try { getContext()?.resume?.(); } catch {}
  }

  function start() {
    if (mutedCalls()) return;
    if (active) return;
    active = true;
    const audio = getFileAudio();
    if (!audio) { startSynth(); return; }
    try { audio.currentTime = 0; } catch {}
    try {
      const result = audio.play();
      if (result && typeof result.catch === "function")
        result.catch((error) => {
          if (!active) return;
          // Blocked by the browser's autoplay rule: use the synth this time, try the file again next ring.
          if (error?.name !== "NotAllowedError") {
            fileFailed = true;
            fileAudio = null;
          }
          if (loopTimer === null) startSynth();
        });
    } catch {
      fileFailed = true;
      startSynth();
    }
  }

  function stop() {
    active = false;
    if (loopTimer !== null) {
      globalThis.window?.clearInterval(loopTimer);
      loopTimer = null;
    }
    safelyStop(fileAudio);
  }

  function playDecline() {
    if (mutedCalls()) return;
    const ctx = getContext();
    if (!ctx) return;
    try { ctx.resume?.(); } catch {}
    const t = ctx.currentTime + 0.02;
    note(t, 659, 0.22, 0.12);
    note(t + 0.22, 523, 0.3, 0.12);
  }

  return { prepare, start, stop, playDecline, stopDecline() {} };
}

// Keypad (DTMF) tones for the simulated phone's 數字鍵盤.
const DTMF = {
  1: [697, 1209], 2: [697, 1336], 3: [697, 1477],
  4: [770, 1209], 5: [770, 1336], 6: [770, 1477],
  7: [852, 1209], 8: [852, 1336], 9: [852, 1477],
  "*": [941, 1209], 0: [941, 1336], "#": [941, 1477],
};
let dtmfContext = null;
export function playKeypadTone(key) {
  if (mutedCalls()) return;
  const pair = DTMF[key];
  const AudioContextClass = globalThis.window?.AudioContext || globalThis.window?.webkitAudioContext;
  if (!pair || !AudioContextClass) return;
  try {
    dtmfContext ||= new AudioContextClass();
    dtmfContext.resume?.();
    const start = dtmfContext.currentTime + 0.01;
    const gain = dtmfContext.createGain();
    gain.gain.setValueAtTime(0.08, start);
    gain.gain.setValueAtTime(0.08, start + 0.14);
    gain.gain.linearRampToValueAtTime(0, start + 0.17);
    gain.connect(dtmfContext.destination);
    for (const frequency of pair) {
      const oscillator = dtmfContext.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start(start);
      oscillator.stop(start + 0.18);
    }
  } catch {}
}
