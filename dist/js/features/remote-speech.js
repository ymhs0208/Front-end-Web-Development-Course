// Shared cancellation, audio playback, and bounded per-language cache for the online voices.
// Long text is split into short pieces: the first piece is small so it comes back quickly and
// starts playing, while the next piece is prepared in the background (one ahead, to stay gentle
// on the free services' rate limits).
const READY_MARK = "⁣"; // text already written for the engine; repeat it on every piece

export function splitSpeech(text, { first = 40, rest = 90 } = {}) {
  const sentences = String(text)
    .split(/(?<=[。！？；!?\n])/)
    .map((part) => part.trim())
    .filter(Boolean);
  const pieces = [];
  let current = "";
  for (const sentence of sentences) {
    const limit = pieces.length ? rest : first;
    if (current && current.length + sentence.length > limit) {
      pieces.push(current);
      current = sentence;
    } else current += sentence;
  }
  if (current) pieces.push(current);
  // A very long single sentence is cut at commas so the first sound still arrives quickly.
  return pieces.flatMap((piece, index) => {
    const limit = index ? rest : first;
    if (piece.length <= limit * 1.6) return [piece];
    const parts = [];
    let chunk = "";
    for (const clause of piece.split(/(?<=[，、,])/)) {
      if (chunk && chunk.length + clause.length > limit) {
        parts.push(chunk);
        chunk = clause;
      } else chunk += clause;
    }
    if (chunk) parts.push(chunk);
    return parts;
  });
}

export function createRemoteSpeech({
  label,
  resolveAudio,
  fetchImpl = (...args) => fetch(...args),
  createAudio = (url) => new Audio(url),
  onState = () => {},
  onError = () => {},
  timeoutMs = 45000,
  pieceSizes = { first: 40, rest: 90 },
  prefetchAhead = 1, // how many later pieces are prepared at the same time
} = {}) {
  const cache = new Map();
  let generation = 0;
  let request;
  let audio;
  let active = false;
  function state(value) {
    active = value === "loading" || value === "playing";
    onState(value);
  }
  function stopAudio() {
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    audio = null;
  }
  function stop() {
    generation++;
    request?.abort();
    request = null;
    stopAudio();
    state("idle");
  }
  function remember(key, url) {
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key, url);
  }
  function resolvePiece(piece, signal) {
    if (cache.has(piece)) return Promise.resolve(cache.get(piece));
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const error = new Error("timeout");
        error.name = "AbortError";
        reject(error);
      }, timeoutMs);
    });
    const work = resolveAudio(piece, { fetchImpl, signal }).then((url) => {
      if (typeof url !== "string" || new URL(url).protocol !== "https:")
        throw new Error(`${label}音檔尚未準備好，請稍後再試。`);
      remember(piece, url);
      return url;
    });
    return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
  }
  function play(url, token, piece) {
    return new Promise((resolve, reject) => {
      stopAudio();
      audio = createAudio(url);
      audio.onended = () => resolve();
      audio.onerror = () => {
        cache.delete(piece);
        const error = new Error(`${label}音檔無法播放，請再按一次朗讀，或改選國語。`);
        reject(error);
      };
      if (token === generation) state("playing");
      Promise.resolve(audio.play()).catch(reject);
    });
  }
  async function speak(text) {
    stop();
    const token = generation;
    let content = String(text || "").trim();
    if (!content) return;
    const mark = content.startsWith(READY_MARK) ? READY_MARK : "";
    if (mark) content = content.slice(1).trim();
    const pieces = splitSpeech(content, pieceSizes).map((piece) => mark + piece);
    const controller = new AbortController();
    request = controller;
    const pending = new Map();
    const ready = new Set();
    const load = (index) => {
      if (!pending.has(index)) {
        const job = resolvePiece(pieces[index], controller.signal);
        job.then(() => ready.add(index), () => {});
        pending.set(index, job);
      }
      return pending.get(index);
    };
    try {
      if (!cache.has(pieces[0])) state("loading");
      for (let index = 0; index < pieces.length; index += 1) {
        // One piece at a time: the services queue requests, so asking for several at once
        // makes the first one slower. The next piece is requested while this one plays.
        // Between pieces, show "準備中" again if the next one is not ready yet (no silent "playing").
        if (index > 0 && !ready.has(index) && !cache.has(pieces[index])) state("loading");
        const url = await load(index);
        if (token !== generation) return;
        for (let ahead = 1; ahead <= prefetchAhead && index + ahead < pieces.length; ahead += 1) load(index + ahead);
        await play(url, token, pieces[index]);
        if (token !== generation) return;
      }
      state("idle");
    } catch (error) {
      if (token !== generation) return;
      stopAudio();
      state(error.name === "NotAllowedError" ? "ready" : "idle");
      onError(
        error.name === "NotAllowedError"
          ? `${label}準備好了，請再按一次「播放語音」。`
          : error.name === "AbortError"
            ? `${label}語音等候較久，請稍後再試，或改選國語。`
            : error.message?.startsWith(label)
              ? error.message
              : `${label}暫時無法連線，請稍後再試，或改選國語。`,
      );
    } finally {
      if (token === generation) request = null;
    }
  }
  return { speak, stop, isActive: () => active };
}
