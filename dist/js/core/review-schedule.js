// Spaced review (Leitner boxes) for every open question: LINE, familiar call and fake shop.
// Pure functions: no DOM or storage. `attempts` is the saved list of { id, correct, time }.
//
// Rules
// - A wrong answer puts the question in box 0: it is due right away.
// - A correct answer moves it up one box; a first answer that is correct starts in box 2.
// - Each box waits longer before the question comes back: 0, 1, 3, 7, 14, 30 days.
// - Questions never answered are "new"; they fill a review only when nothing is due.

export const DAY_MS = 24 * 60 * 60 * 1000;
export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
export const MASTERED_BOX = REVIEW_INTERVAL_DAYS.length - 1;
export const FIRST_CORRECT_BOX = 2;

// Where one question stands, from its own attempts in time order.
export function reviewState(history) {
  let box = null;
  let last = null;
  let wrongCount = 0;
  for (const attempt of history) {
    if (!attempt || typeof attempt.correct !== "boolean") continue;
    if (!attempt.correct) {
      box = 0;
      wrongCount += 1;
    } else box = box === null ? FIRST_CORRECT_BOX : Math.min(MASTERED_BOX, box + 1);
    last = attempt;
  }
  if (box === null) return { box: null, isNew: true, dueAt: 0, wrongCount: 0, lastCorrect: null };
  const time = Number.isFinite(last.time) ? last.time : 0;
  return {
    box,
    isNew: false,
    dueAt: time + REVIEW_INTERVAL_DAYS[box] * DAY_MS,
    lastTime: time,
    wrongCount,
    lastCorrect: last.correct,
  };
}

// Every question with its review state, most urgent first.
export function reviewQueue(questionIds, attempts, now = Date.now()) {
  const byId = new Map(questionIds.map((id) => [id, []]));
  for (const attempt of Array.isArray(attempts) ? attempts : []) {
    byId.get(attempt?.id)?.push(attempt);
  }
  return questionIds
    .map((id) => {
      const history = byId.get(id).slice().sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
      const state = reviewState(history);
      return { id, ...state, due: !state.isNew && state.dueAt <= now };
    })
    .sort((a, b) => {
      if (a.due !== b.due) return a.due ? -1 : 1;
      if (a.due) return a.box - b.box || a.dueAt - b.dueAt;
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      return a.dueAt - b.dueAt;
    });
}

export function dueReviewIds(questionIds, attempts, now = Date.now()) {
  return reviewQueue(questionIds, attempts, now).filter((item) => item.due).map((item) => item.id);
}

// Up to `count` questions for one review: due first, then new, then the soonest due.
export function pickReviewIds(questionIds, attempts, count = 3, now = Date.now()) {
  return reviewQueue(questionIds, attempts, now).slice(0, count).map((item) => item.id);
}

// The next time something becomes due (for "下次複習" text), or null.
export function nextReviewAt(questionIds, attempts, now = Date.now()) {
  const upcoming = reviewQueue(questionIds, attempts, now).filter((item) => !item.isNew && !item.due);
  return upcoming.length ? Math.min(...upcoming.map((item) => item.dueAt)) : null;
}

// "今天"、"明天"、"3 天後" for a due time.
export function describeDue(dueAt, now = Date.now()) {
  if (dueAt <= now) return "今天";
  const days = Math.ceil((dueAt - now) / DAY_MS);
  return days <= 1 ? "明天" : `${days} 天後`;
}
