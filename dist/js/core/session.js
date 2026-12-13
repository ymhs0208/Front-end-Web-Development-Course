// Keep an in-progress exercise through refreshes without recording answers twice.
import { STARTING_MONEY, WALLET_VERSION, WRONG_ANSWER_PENALTY, restoreWalletBalance } from "./money.js?v=welcome-wallet";
import { activeLineQuestionIds, activeRandomQuestionIds } from "../data/questions.js?v=20261212";
import { validateShopSession } from "./shop-engine.js?v=20261212";
import { isRandomPracticeQuestionSet } from "./random-practice.js?v=rp-20261201";
const KEY = "vault-exercise-v1";
export function validateDraft(draft, questions) {
  const maxQuestions = draft?.branchFlow === true ? 8 : 3;
  if (
    !draft ||
    !Array.isArray(draft.ids) ||
    !draft.ids.length ||
    draft.ids.length > maxQuestions
  )
    return null;
  const selected = draft.ids.map((id) => questions.find((q) => q.id === id));
  if (selected.some((q) => !q) || new Set(draft.ids).size !== draft.ids.length)
    return null;
  const branchFlow = draft.branchFlow === true;
  const randomPractice = draft.randomPractice === true;
  const reviewPractice = randomPractice && draft.reviewPractice === true;
  const branchScenario = selected[0]?.branchScenario || null;
  if (randomPractice && branchFlow) return null;
  if (randomPractice && !reviewPractice && !isRandomPracticeQuestionSet(selected.map((question) => question.id)))
    return null;
  if (
    !branchFlow &&
    selected.some((question) =>
      !(randomPractice ? activeRandomQuestionIds : activeLineQuestionIds).includes(question.id),
    )
  )
    return null;
  const money = draft.money === undefined ? STARTING_MONEY : restoreWalletBalance(draft.money, draft.walletVersion, branchFlow);
  if (money === null) return null;
  if (
    branchFlow &&
    (!branchScenario || selected.some((q) => q.branchScenario !== branchScenario))
  )
    return null;
  const nextQuestion =
    typeof draft.nextId === "string"
      ? questions.find((q) => q.id === draft.nextId)
      : null;
  if (
    branchFlow &&
    draft.nextId != null &&
    (!nextQuestion || nextQuestion.branchScenario !== branchScenario)
  )
    return null;
  if (
    !Number.isInteger(draft.index) ||
    draft.index < 0 ||
    draft.index >= selected.length
  )
    return null;
  if (
    typeof draft.answered !== "boolean" ||
    typeof draft.complete !== "boolean"
  )
    return null;
  if (draft.answered && typeof draft.correct !== "boolean") return null;
  if (
    branchFlow &&
    draft.answered &&
    (!Number.isInteger(draft.selectedAnswer) ||
      draft.selectedAnswer < 0 ||
      draft.selectedAnswer >= selected[draft.index].options.length)
  )
    return null;
  const answeredCount = draft.index + Number(draft.answered);
  const branchPath = Array.isArray(draft.branchPath) ? draft.branchPath : [];
  if (branchFlow && branchPath.length !== answeredCount) return null;
  if (branchFlow) {
    for (let i = 0; i < branchPath.length; i++) {
      const step = branchPath[i];
      const question = selected[i];
      if (
        !step ||
        step.nodeId !== question.id ||
        step.questionId !== question.id ||
        !Number.isInteger(step.optionIndex) ||
        step.optionIndex < 0 ||
        step.optionIndex >= question.options.length ||
        step.optionText !== question.options[step.optionIndex] ||
        typeof step.correct !== "boolean" ||
        step.correct !== (step.optionIndex === question.answer)
      )
        return null;
      const expectedNext =
        i + 1 < branchPath.length
          ? branchPath[i + 1].nodeId
          : draft.answered
            ? (draft.nextId ?? null)
            : (selected[branchPath.length]?.id ?? null);
      if ((question.next[step.optionIndex] ?? null) !== expectedNext) return null;
    }
    if (branchPath.filter((step) => step.correct).length !== draft.score)
      return null;
  }
  if (
    !Number.isInteger(draft.score) ||
    draft.score < 0 ||
    draft.score > answeredCount
  )
    return null;
  if (
    draft.complete &&
    (!draft.answered || draft.index !== selected.length - 1)
  )
    return null;
  return {
    qs: selected,
    index: draft.index,
    score: draft.score,
    // A saved round from an older version only knows its most recent result.
    outcomes: selected.slice(0, answeredCount).map((_, index) => {
      if (branchFlow) return branchPath[index].correct;
      if (index === draft.index) return draft.correct;
      const result = draft.outcomes?.[index];
      return typeof result === "boolean" ? result : null;
    }),
    answered: draft.answered,
    complete: draft.complete,
    correct: draft.correct,
    selectedAnswer: Number.isInteger(draft.selectedAnswer)
      ? draft.selectedAnswer
      : null,
    branchPath: branchPath.map((step) => ({
      nodeId: step.nodeId,
      questionId: step.questionId,
      optionIndex: step.optionIndex,
      optionText: step.optionText,
      correct: step.correct,
    })),
    branchFlow,
    randomPractice,
    shopState: randomPractice && selected[draft.index]?.type === "shop" && draft.shopState?.ids?.length === 1 && draft.shopState.ids[0] === selected[draft.index].id
      ? validateShopSession(draft.shopState, questions) : null,
    branchScenario,
    money,
    lastMoneyLoss: Number.isInteger(draft.lastMoneyLoss) && draft.lastMoneyLoss >= 0 && draft.lastMoneyLoss <= WRONG_ANSWER_PENALTY
      ? draft.lastMoneyLoss
      : 0,
    wrongAnswerAcknowledged: draft.wrongAnswerAcknowledged === true,
    wrongActionPending: draft.wrongActionPending === true,
    wrongActionReason: typeof draft.wrongActionReason === "string" ? draft.wrongActionReason.slice(0, 240) : "",
    bankruptAcknowledged: draft.bankruptAcknowledged === true,
    nextId: typeof draft.nextId === "string" ? draft.nextId : null,
    questionView: draft.questionView === "choose" ? "choose" : "read",
    readerOffset:
      Number.isInteger(draft.readerOffset) && draft.readerOffset >= 0
        ? draft.readerOffset
        : 0,
    readerHistory: Array.isArray(draft.readerHistory)
      ? draft.readerHistory.filter((x) => Number.isInteger(x) && x >= 0)
      : [],
    interactionStage: draft.interactionStage === "job-refusal"
      ? "job-block-ready"
      : ["compose", "fake-site", "screen-share", "hangup", "call-incoming", "call-active", "call-followup", "call-ended", "call-declined", "call-final-declined", "call-followup-declined", "call-followup-missed", "call-result-risk", "call-result-safe", "job-contact", "job-payment", "job-payment-warning", "job-block-ready", "job-menu", "job-blocked", "branch-ringing"].includes(draft.interactionStage)
      ? draft.interactionStage
      : "chat",
    jobMenuReturnStage: ["job-contact", "job-block-ready"].includes(draft.jobMenuReturnStage)
      ? draft.jobMenuReturnStage
      : null,
    jobMenuNotice: typeof draft.jobMenuNotice === "string" ? draft.jobMenuNotice.slice(0, 320) : "",
    jobNotificationsMuted: draft.jobNotificationsMuted === true,
    jobReminderMessageCount:
      selected[draft.index]?.id === "line-scam-9" && draft.jobNotificationsMuted === true
        ? draft.jobReminderMessageCount === 2 ? 2 : 1
        : 0,
    jobReplyMessageCount:
      selected[draft.index]?.id === "line-scam-9" && ["job-contact", "job-payment", "job-payment-warning", "job-block-ready", "job-menu", "job-blocked"].includes(draft.interactionStage)
        ? draft.jobReplyMessageCount === 2 ? 2 : 1
        : 0,
    callStartedAt: Number.isFinite(draft.callStartedAt) ? draft.callStartedAt : null,
    callCount: Number.isInteger(draft.callCount) && draft.callCount >= 0 && draft.callCount <= 2
      ? draft.callCount
      : draft.interactionStage === "call-final-declined"
        ? 2
        : ["call-incoming", "call-active", "call-followup", "call-ended", "call-declined", "call-followup-declined", "call-followup-missed"].includes(draft.interactionStage)
          ? 1
          : 0,
    sentMessage: typeof draft.sentMessage === "string" ? draft.sentMessage : "",
    declineCount: Number.isInteger(draft.declineCount) && draft.declineCount >= 0 ? Math.min(1, draft.declineCount) : 0,
    declinedCall: draft.declinedCall === true,
    level: Number.isInteger(draft.level) && draft.level >= 1 && draft.level <= 3 ? draft.level : null,
    levelTheme: ["line", "call", "shop"].includes(draft.levelTheme) ? draft.levelTheme : null,
    replay: draft.replay === true,
    missRecorded: draft.missRecorded === true,
    reviewPractice,
  };
}
export function restoreSession(questions) {
  try {
    return validateDraft(JSON.parse(sessionStorage.getItem(KEY)), questions);
  } catch {
    return null;
  }
}
export function saveSession(session) {
  try {
    if (!session) sessionStorage.removeItem(KEY);
    else
      sessionStorage.setItem(
        KEY,
        JSON.stringify({
          ids: session.qs.map((q) => q.id),
          index: session.index,
          score: session.score,
          outcomes: session.outcomes,
          answered: session.answered,
          complete: session.complete,
          correct: session.correct,
          selectedAnswer: session.selectedAnswer,
          branchPath: session.branchPath,
          branchFlow: session.branchFlow,
          randomPractice: session.randomPractice === true,
          reviewPractice: session.reviewPractice === true,
          shopState: session.shopState ?? null,
          money: session.money,
          walletVersion: WALLET_VERSION,
          lastMoneyLoss: session.lastMoneyLoss ?? 0,
          wrongAnswerAcknowledged: session.wrongAnswerAcknowledged === true,
          wrongActionPending: session.wrongActionPending === true,
          wrongActionReason: session.wrongActionReason ?? "",
          bankruptAcknowledged: session.bankruptAcknowledged,
          nextId: session.nextId,
          questionView: session.questionView,
          readerOffset: session.readerOffset,
          readerHistory: session.readerHistory,
          interactionStage: session.interactionStage,
          jobMenuReturnStage: session.jobMenuReturnStage ?? null,
          jobMenuNotice: session.jobMenuNotice ?? "",
          jobNotificationsMuted: session.jobNotificationsMuted === true,
          jobReminderMessageCount: session.jobReminderMessageCount ?? 0,
          jobReplyMessageCount: session.jobReplyMessageCount ?? 0,
          callStartedAt: session.callStartedAt ?? null,
          callCount: session.callCount ?? 0,
          sentMessage: session.sentMessage,
          declineCount: session.declineCount ?? 0,
          level: session.level ?? null,
          levelTheme: session.levelTheme ?? null,
          replay: session.replay === true,
          missRecorded: session.missRecorded === true,
          declinedCall: session.declinedCall === true,
        }),
      );
  } catch {
    /* A blocked session store must not stop the exercise. */
  }
}
