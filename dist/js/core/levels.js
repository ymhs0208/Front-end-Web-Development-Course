// Level progress: each practice theme is three levels (one question each), unlocked in order.
// The wallet carries over between a theme's levels, and the result is graded by the money left.
import { PHONE_CALL_STARTING_MONEY, STARTING_MONEY, WRONG_ANSWER_PENALTY } from "./money.js?v=nav-3";

export const LEVEL_COUNT = 3;
const KEY = "vault-levels-v1";

export const levelThemes = {
  line: {
    id: "line",
    title: "LINE 詐騙情境",
    subtitle: "陌生訊息、假客服、假工作",
    mode: "line",
    ids: ["line-scam-1", "line-scam-5", "line-scam-9"],
    startMoney: STARTING_MONEY,
    icon: "line",
    image: "assets/card-line-scam-pixel.png",
  },
  call: {
    id: "call",
    title: "熟人來電借錢",
    subtitle: "電話來電模擬，每關一通電話",
    mode: "borrow-branch",
    ids: ["l4", "l5", "l6"],
    startMoney: PHONE_CALL_STARTING_MONEY,
    icon: "phone",
    image: "assets/card-familiar-call-pixel.png",
  },
  shop: {
    id: "shop",
    title: "假購物網站找碴",
    subtitle: "在虛構網站點出可疑的地方",
    mode: "shop",
    ids: ["shop-scam-1", "shop-scam-2", "shop-scam-3"],
    startMoney: STARTING_MONEY,
    icon: "shop",
    image: "assets/card-fake-shop-pixel.png",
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
  try {
    const raw = JSON.parse(storage()?.getItem(KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function writeAll(all, { silent = false } = {}) {
  try {
    storage()?.setItem(KEY, JSON.stringify(all));
  } catch {}
  if (silent) return;
  try {
    globalThis.window?.dispatchEvent?.(new globalThis.CustomEvent("vault:levels-changed"));
  } catch {}
}

function fresh(theme) {
  return { cleared: 0, money: theme.startMoney, results: [], best: null, lastEvent: null, misses: {} };
}

// Read one theme's progress, repairing anything out of range.
export function getLevelProgress(themeId) {
  const theme = levelThemes[themeId];
  if (!theme) return null;
  const saved = readAll()[themeId];
  if (!saved || typeof saved !== "object") return fresh(theme);
  const cleared = Number.isInteger(saved.cleared) ? Math.min(Math.max(saved.cleared, 0), LEVEL_COUNT) : 0;
  const money = Number.isInteger(saved.money) && saved.money >= 0 && saved.money <= theme.startMoney ? saved.money : theme.startMoney;
  const results = Array.isArray(saved.results) ? saved.results.slice(0, cleared) : [];
  const best = saved.best && Number.isInteger(saved.best.money) ? saved.best : null;
  const lastEvent = typeof saved.lastEvent === "string" ? saved.lastEvent : null;
  const misses = {};
  for (const [level, count] of Object.entries(saved.misses && typeof saved.misses === "object" ? saved.misses : {}))
    if (Number.isInteger(count) && count > 0 && Number(level) >= 1 && Number(level) <= LEVEL_COUNT) misses[level] = count;
  return { cleared, money, results, best, lastEvent, misses };
}

function saveProgress(themeId, progress, options) {
  const all = readAll();
  all[themeId] = progress;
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

// A cleared level can be played again as practice: it starts with the money the level began with.
export function canReplayLevel(themeId, level) {
  return levelState(themeId, level) === "cleared";
}

export function moneyBeforeLevel(themeId, level) {
  const theme = levelThemes[themeId];
  const progress = getLevelProgress(themeId);
  if (!theme || !progress) return 0;
  return level <= 1 ? theme.startMoney : progress.results[level - 2]?.moneyAfter ?? theme.startMoney;
}

// One-time banner after a replay (nothing else in the progress changes).
export function noteLevelReplay(themeId, level) {
  const progress = getLevelProgress(themeId);
  if (progress) saveProgress(themeId, { ...progress, lastEvent: `replayed-${level}` });
}

// A wrong answer in the open level: the money is gone for good, and the level stays open until answered correctly.
export function recordLevelMiss(themeId, level, moneyAfter) {
  const theme = levelThemes[themeId];
  const progress = getLevelProgress(themeId);
  if (!theme || !progress || level !== progress.cleared + 1) return progress;
  const money = Number.isInteger(moneyAfter) ? Math.max(0, Math.min(moneyAfter, progress.money)) : progress.money;
  const misses = { ...progress.misses, [level]: (progress.misses[level] || 0) + 1 };
  const next = { ...progress, money, misses, lastEvent: `missed-${level}` };
  saveProgress(themeId, next, { silent: true });
  return next;
}

// Grade by money kept: every wrong answer costs one penalty.
export function gradeFor(money, startMoney) {
  if (money <= 0) return { key: "broke", label: "破產", title: "錢被騙光了", note: "再練一次，把錢守住！" };
  const lost = Math.round((startMoney - money) / WRONG_ANSWER_PENALTY);
  if (lost <= 0) return { key: "gold", label: "金錢包", title: "守財高手", note: "一塊錢都沒被騙走！" };
  if (lost === 1) return { key: "silver", label: "銀錢包", title: "防詐好手", note: "只被騙走一次。" };
  if (lost === 2) return { key: "bronze", label: "銅錢包", title: "還要加油", note: "被騙走兩次，再練練看。" };
  return { key: "iron", label: "鐵錢包", title: "再接再厲", note: "多練幾次就會越來越熟。" };
}

// Record a finished level. Returns the updated progress.
export function recordLevelResult(themeId, level, result) {
  const theme = levelThemes[themeId];
  const progress = getLevelProgress(themeId);
  if (!theme || !progress || level !== progress.cleared + 1) return progress;
  const money = Number.isInteger(result.moneyAfter) ? Math.max(0, Math.min(result.moneyAfter, theme.startMoney)) : progress.money;
  const results = [...progress.results.slice(0, level - 1), {
    questionId: theme.ids[level - 1],
    correct: result.correct === true,
    optionIndex: Number.isInteger(result.optionIndex) ? result.optionIndex : null,
    declined: result.declined === true,
    misses: progress.misses[level] || 0,
    moneyAfter: money,
  }];
  const next = { cleared: level, money, results, best: progress.best, lastEvent: `cleared-${level}`, misses: progress.misses };
  if (level === LEVEL_COUNT) {
    const grade = gradeFor(money, theme.startMoney);
    if (!progress.best || money > progress.best.money)
      next.best = { money, grade: grade.key, completedAt: Date.now() };
  }
  saveProgress(themeId, next);
  return next;
}

// Bankrupt or "再挑戰一次": start the theme over with a full wallet. The best grade is kept.
export function resetLevels(themeId, reason = "restart") {
  const theme = levelThemes[themeId];
  if (!theme) return null;
  const progress = getLevelProgress(themeId);
  const next = { ...fresh(theme), best: progress?.best ?? null, lastEvent: reason };
  saveProgress(themeId, next);
  return next;
}

// "重置進度": every theme back to level 1 with a full wallet, best results forgotten.
export function resetAllLevels() {
  writeAll({});
}

export function clearLevelEvent(themeId) {
  const progress = getLevelProgress(themeId);
  if (!progress?.lastEvent) return;
  // Silent: the banner was just shown; re-rendering now would hide it immediately.
  saveProgress(themeId, { ...progress, lastEvent: null }, { silent: true });
}
