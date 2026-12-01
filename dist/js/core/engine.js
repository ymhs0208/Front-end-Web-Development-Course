import {
  activeLineQuestionIds,
  branchScenarios,
} from "../data/questions.js?v=nav-3";
import { RANDOM_PRACTICE_THEME_IDS } from "./random-practice.js?v=rp-20261201";

export function shuffle(a) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Pure functions: no DOM or browser storage dependencies.
export function findMistakes(questions, attempts) {
  return questions.filter((question) => {
    const history = attempts.filter((attempt) => attempt.id === question.id);
    return history.length > 0 && !history.at(-1).correct;
  });
}
export function selectReview(
  questions,
  attempts,
  count = 3,
  random = Math.random,
  now = Date.now(),
) {
  return questions
    .map((q) => {
      const history = attempts.filter((a) => a.id === q.id);
      let priority = !history.length
        ? 150
        : 100 - Math.min(90, history.length * 15);
      if (history.length && !history.at(-1).correct) {
        priority = 200 + (now - history.at(-1).time) / 1e10;
      }
      return { question: q, priority: priority + random() * 3 };
    })
    .sort((a, b) => b.priority - a.priority)
    .slice(0, count)
    .map((entry) => entry.question);
}
export function selectRandomPracticeQuestions(questions, previousIds = [], random = Math.random) {
  const previous = new Set(Array.isArray(previousIds) ? previousIds : []);
  return RANDOM_PRACTICE_THEME_IDS.map((themeIds) => {
    const topicQuestions = themeIds
      .map((id) => questions.find((question) => question.id === id))
      .filter(Boolean);
    const unseenThisRound = topicQuestions.filter((question) => !previous.has(question.id));
    const candidates = unseenThisRound.length ? unseenThisRound : topicQuestions;
    if (!candidates.length) return null;
    const draw = Number(random());
    const index = Math.min(
      candidates.length - 1,
      Math.floor(Math.max(0, Number.isFinite(draw) ? draw : 0) * candidates.length),
    );
    return candidates[index];
  }).filter(Boolean);
}
export function selectQuestions(questions, attempts, mode, questionId, previousIds = []) {
  const regularQuestions = questions.filter(
    (q) => !q.branchScenario && activeLineQuestionIds.includes(q.id),
  );
  if (questionId) return regularQuestions.filter((q) => q.id === questionId);
  const scenario = branchScenarios.find((item) => item.mode === mode);
  if (scenario)
    return questions.filter((q) => q.id === scenario.startId).slice(0, 1);
  if (mode === "review") return selectReview(regularQuestions, attempts);
  if (mode === "random") return selectRandomPracticeQuestions(questions, previousIds);
  if (mode === "all" || mode === "line") return shuffle(regularQuestions);
  return shuffle(regularQuestions.filter((q) => q.type === mode)).slice(0, 3);
}
