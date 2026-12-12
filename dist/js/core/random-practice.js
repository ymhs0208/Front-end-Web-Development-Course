import {
  activeCallQuestionIds,
  activeLineQuestionIds,
  activeRandomQuestionIds,
  activeShopQuestionIds,
} from "../data/questions.js?v=20261212";

export const RANDOM_PRACTICE_LAST_KEY = "vault-random-practice-last-v1";
export const RANDOM_PRACTICE_THEME_IDS = [
  activeLineQuestionIds,
  activeCallQuestionIds,
  activeShopQuestionIds,
];

export function isRandomPracticeQuestionSet(ids) {
  if (!Array.isArray(ids) || ids.length !== RANDOM_PRACTICE_THEME_IDS.length) return false;
  if (new Set(ids).size !== ids.length || ids.some((id) => !activeRandomQuestionIds.includes(id))) return false;
  return RANDOM_PRACTICE_THEME_IDS.every((themeIds) => ids.filter((id) => themeIds.includes(id)).length === 1);
}

export function readLastRandomPracticeQuestionIds(storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(RANDOM_PRACTICE_LAST_KEY) || "null");
    return isRandomPracticeQuestionSet(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function rememberRandomPracticeQuestionIds(ids, storage) {
  if (!isRandomPracticeQuestionSet(ids)) return false;
  try {
    (storage ?? globalThis.localStorage).setItem(RANDOM_PRACTICE_LAST_KEY, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}
