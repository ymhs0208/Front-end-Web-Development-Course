// Level progress: each practice theme is three levels (one question each), unlocked in order.
// All practice modes spend from one wallet. Theme progress and grades are recorded separately.
import { STARTING_MONEY, WALLET_VERSION, WRONG_ANSWER_PENALTY, applyWrongAnswerPenalty, restoreWalletBalance } from "./money.js?v=welcome-wallet";

export const LEVEL_COUNT = 3;
export const WALLET_STORAGE_KEY = "vault-levels-v1";
let volatileProgress = {};
let storageWriteFailed = false;

export const levelThemes = {
  line: {
    id: "line",
    title: "LINE 詐騙情境",
    subtitle: "陌生訊息、假客服、假工作",
    mode: "line",
    ids: ["line-scam-1", "line-scam-5", "line-scam-9"],
    startMoney: STARTING_MONEY,
    icon: "line",
    image: "assets/level-line-illustration.webp",
  },
  call: {
    id: "call",
    title: "熟人來電借錢",
    subtitle: "電話來電模擬，每關一通電話",
    mode: "borrow-branch",
    ids: ["l4", "l5", "l6"],
    startMoney: STARTING_MONEY,
    icon: "phone",
    image: "assets/level-call-illustration.webp",
  },
  shop: {
    id: "shop",
    title: "假購物網站找碴",
    subtitle: "在虛構網站點出可疑的地方",
    mode: "shop",
    ids: ["shop-scam-1", "shop-scam-2", "shop-scam-3"],
    startMoney: STARTING_MONEY,
    icon: "shop",
    image: "assets/level-shop-illustration.webp",
  },
};

export function themeForQuestion(questionId) {
  return Object.values(levelThemes).find((theme) => theme.ids.includes(questionId)) || null;
}

function storage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function readAll() {
  if (storageWriteFailed) return volatileProgress;
  try {
    const source = storage();
    if (!source) return volatileProgress;
    const raw = JSON.parse(source.getItem(WALLET_STORAGE_KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return volatileProgress;
  }
}

function writeAll(all, { silent = false } = {}) {
  volatileProgress = all;
  try {
    storage()?.setItem(WALLET_STORAGE_KEY, JSON.stringify(all));
  } catch {
    storageWriteFailed = true;
  }
  if (silent) return;
  try {
    globalThis.window?.dispatchEvent?.(new globalThis.CustomEvent("vault:levels-changed"));
  } catch {}
}

function walletBalance(all) {
  const current = restoreWalletBalance(all.sharedMoney, WALLET_VERSION);
  if (current !== null) return current;

  // Keep the lowest existing balance when moving from three separate wallets.
  return Object.keys(levelThemes).reduce((lowest, id) => {
    const saved = all[id];
    return Math.min(lowest, restoreWalletBalance(saved?.money, saved?.walletVersion, id === "call") ?? STARTING_MONEY);
  }, STARTING_MONEY);
}

export function getWalletBalance() {
  return walletBalance(readAll());
}

export function refillWalletIfEmpty() {
  const all = readAll();
  const money = walletBalance(all);
  if (money > 0) return money;
  writeAll({ ...all, sharedMoney: STARTING_MONEY });
  return STARTING_MONEY;
}

export function debitWallet() {
  const all = readAll();
  const debit = applyWrongAnswerPenalty(walletBalance(all));
  writeAll({ ...all, sharedMoney: debit.money }, { silent: true });
  return debit;
}

function fresh(money) {
  return { cleared: 0, money, results: [], best: null, gradeMoney: null, lastEvent: null, misses: {} };
}

// Read one theme's progress, repairing anything out of range.
export function getLevelProgress(themeId) {
  return readProgress(readAll(), themeId);
}

function readProgress(all, themeId) {
  const theme = levelThemes[themeId];
  if (!theme) return null;
  const saved = all[themeId];
  const money = walletBalance(all);
  if (!saved || typeof saved !== "object") return fresh(money);
  const cleared = Number.isInteger(saved.cleared) ? Math.min(Math.max(saved.cleared, 0), LEVEL_COUNT) : 0;
  const balance = (value) => restoreWalletBalance(value, saved.walletVersion, themeId === "call");
  const results = Array.isArray(saved.results)
    ? saved.results.slice(0, cleared).map((result) => ({ ...result, moneyAfter: balance(result?.moneyAfter) }))
    : [];
  const bestMoney = balance(saved.best?.money);
  const best = bestMoney === null ? null : { ...saved.best, money: bestMoney };
  const lastEvent = typeof saved.lastEvent === "string" ? saved.lastEvent : null;
  const misses = {};
  for (const [level, count] of Object.entries(saved.misses && typeof saved.misses === "object" ? saved.misses : {}))
    if (Number.isInteger(count) && count > 0 && Number(level) >= 1 && Number(level) <= LEVEL_COUNT) misses[level] = count;
  const gradeMoney = cleared === LEVEL_COUNT ? balance(saved.gradeMoney) ?? results.at(-1)?.moneyAfter ?? bestMoney : null;
  return { cleared, money, results, best, gradeMoney, lastEvent, misses };
}

function saveProgress(all, themeId, progress, options) {
  const { money, ...record } = progress;
  all[themeId] = { ...record, walletVersion: WALLET_VERSION };
  all.sharedMoney = money;
  writeAll(all, options);
}

export function levelState(themeId, level) {
  const progress = getLevelProgress(themeId);
  if (!progress) return "locked";
  if (level <= progress.cleared) return "cleared";
  if (level === progress.cleared + 1) return "open";
  return "locked";
}

export function canPlayLevel(themeId, level) {
  return levelState(themeId, level) === "open";
}

// A cleared level can be played again as practice without a deduction.
export function canReplayLevel(themeId, level) {
  return levelState(themeId, level) === "cleared";
}

// One-time banner after a replay (nothing else in the progress changes).
export function noteLevelReplay(themeId, level) {
  const all = readAll();
  const progress = readProgress(all, themeId);
  if (progress) saveProgress(all, themeId, { ...progress, lastEvent: `replayed-${level}` });
}

// A wrong answer in the open level: the money is gone for good, and the level stays open until answered correctly.
export function recordLevelMiss(themeId, level, moneyAfter) {
  const all = readAll();
  const progress = readProgress(all, themeId);
  if (!progress || level !== progress.cleared + 1) return { ...progress, money: walletBalance(all), loss: 0 };
  const money = Number.isInteger(moneyAfter)
    ? Math.max(0, Math.min(moneyAfter, progress.money))
    : applyWrongAnswerPenalty(progress.money).money;
  const misses = { ...progress.misses, [level]: (progress.misses[level] || 0) + 1 };
  const next = { ...progress, money, misses, lastEvent: `missed-${level}` };
  saveProgress(all, themeId, next, { silent: true });
  return { ...next, loss: progress.money - money };
}

// Grade by money kept: every wrong answer costs one penalty.
export function gradeFor(money, startMoney) {
  if (money <= 0) return { key: "broke", label: "破產", title: "我的錢包用完了", note: "再練一次，把錢守住！" };
  const lost = Math.round((startMoney - money) / WRONG_ANSWER_PENALTY);
  if (lost <= 0) return { key: "gold", label: "金錢包", title: "守財高手", note: "一塊錢都沒被騙走！" };
  if (lost === 1) return { key: "silver", label: "銀錢包", title: "防詐好手", note: "只被騙走一次。" };
  if (lost === 2) return { key: "bronze", label: "銅錢包", title: "還要加油", note: "被騙走兩次，再練練看。" };
  return { key: "iron", label: "鐵錢包", title: "再接再厲", note: "多練幾次就會越來越熟。" };
}

// Record a finished level. Returns the updated progress.
export function recordLevelResult(themeId, level, result) {
  const theme = levelThemes[themeId];
  const all = readAll();
  const progress = readProgress(all, themeId);
  if (!theme || !progress || level !== progress.cleared + 1) return progress;
  const money = result.correct !== true && Number.isInteger(result.moneyAfter)
    ? Math.max(0, Math.min(result.moneyAfter, progress.money))
    : progress.money;
  const results = [...progress.results.slice(0, level - 1), {
    questionId: theme.ids[level - 1],
    correct: result.correct === true,
    optionIndex: Number.isInteger(result.optionIndex) ? result.optionIndex : null,
    declined: result.declined === true,
    misses: progress.misses[level] || Number(result.correct !== true),
    moneyAfter: money,
  }];
  const next = { cleared: level, money, results, best: progress.best, gradeMoney: null, lastEvent: `cleared-${level}`, misses: progress.misses };
  if (level === LEVEL_COUNT) {
    const misses = results.reduce((sum, item) => sum + (item.misses || 0), 0);
    const gradeMoney = Math.max(0, theme.startMoney - misses * WRONG_ANSWER_PENALTY);
    next.gradeMoney = gradeMoney;
    if (!progress.best || gradeMoney > progress.best.money)
      next.best = { money: gradeMoney, grade: gradeFor(gradeMoney, theme.startMoney).key, completedAt: Date.now() };
  }
  saveProgress(all, themeId, next);
  return next;
}

// Restarting a theme clears its levels. Bankruptcy also replenishes the empty shared wallet.
export function resetLevels(themeId, reason = "restart") {
  const theme = levelThemes[themeId];
  if (!theme) return null;
  const all = readAll();
  const progress = readProgress(all, themeId);
  const money = reason === "bankrupt" && progress.money === 0 ? STARTING_MONEY : progress.money;
  const next = { ...fresh(money), best: progress.best, lastEvent: reason };
  saveProgress(all, themeId, next);
  return next;
}

// "重置進度": every theme back to level 1 with a full wallet, best results forgotten.
export function resetAllLevels() {
  writeAll({ sharedMoney: STARTING_MONEY });
}

export function clearLevelEvent(themeId) {
  const all = readAll();
  const progress = readProgress(all, themeId);
  if (!progress?.lastEvent) return;
  // Silent: the banner was just shown; re-rendering now would hide it immediately.
  saveProgress(all, themeId, { ...progress, lastEvent: null }, { silent: true });
}
