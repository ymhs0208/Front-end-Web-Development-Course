import { activeCallQuestionIds, activeLineQuestionIds, activeRandomQuestionIds, activeShopQuestionIds } from "../data/questions.js?v=20261212";

// Each saved, valid attempt earns one star, including repeat practice and mistakes.
export function getRewards(attempts, questions) {
  const validIds = new Set(questions.map((q) => q.id));
  const regularQuestions = questions.filter(
    (q) => !q.branchScenario && activeLineQuestionIds.includes(q.id),
  );
  const validAttempts = attempts.filter(
    (a) => a && validIds.has(a.id) && typeof a.correct === "boolean",
  );
  const regularIds = new Set(regularQuestions.map((question) => question.id));
  const lineAttempts = validAttempts.filter(({ id }) => regularIds.has(id));
  const completed = new Set(lineAttempts.map(({ id }) => id));
  const answeredCorrectly = new Set(validAttempts.filter(({ correct }) => correct).map(({ id }) => id));
  const mastered = (ids) => ids.length > 0 && ids.every((id) => answeredCorrectly.has(id));
  const total = regularQuestions.length;
  const completedCount = completed.size;
  const stars = validAttempts.length;
  const badges = [
    {
      id: "first",
      title: "完成第一次練習",
      description: "完成任一題 LINE 詐騙情境",
      earned: completedCount >= 1,
      icon: "step",
    },
    {
      id: "three",
      title: "認真練習",
      description: "完成 2 個不同的 LINE 詐騙情境",
      earned: completedCount >= 2,
      icon: "star",
    },
    {
      id: "types",
      title: "生活守護者",
      description: "每個 LINE 詐騙情境都至少答對一次",
      earned: mastered(regularQuestions.map((question) => question.id)),
      icon: "shield",
    },
    {
      id: "all",
      title: "完成 LINE 練習",
      description: "完成全部 LINE 詐騙情境",
      earned: total > 0 && completedCount === total,
      icon: "medal",
    },
    {
      id: "call",
      title: "查證高手",
      description: "三種熟人來電都至少答對一次",
      earned: mastered(activeCallQuestionIds),
      icon: "phone",
    },
    {
      id: "shop",
      title: "購物偵探",
      description: "三種購物陷阱都至少答對一次",
      earned: mastered(activeShopQuestionIds),
      icon: "magnifier",
    },
    {
      id: "vault",
      title: "金庫守護者",
      description: "三個主題共九題都至少答對一次",
      earned: mastered(activeRandomQuestionIds),
      icon: "award",
    },
  ];
  return {
    stars,
    completed: completedCount,
    total,
    badges,
    earned: badges.filter((b) => b.earned).length,
  };
}

// The companion grows with participation stars; collection continues after the crown.
export function getCompanion(stars, total) {
  const crownStars = 9;
  const complete = stars >= crownStars;
  const grown = stars >= 3;
  const next =
    stars < 1 ? 1 : stars < 3 ? 3 : crownStars;
  return {
    stage: complete ? "guardian" : grown ? "helper" : "friend",
    title: complete ? "安心守護隊長" : grown ? "勇敢防詐夥伴" : "小小安心夥伴",
    message: complete
      ? "持續練習，你是安心守護隊長！"
      : grown
        ? "越練越安心，我陪你一起！"
        : "你好呀！我們一起學防詐。",
    remaining: Math.max(0, next - stars),
    goal: complete
      ? "再練一題，再多一顆星！"
      : stars < 1
        ? "拿到第一顆星"
        : stars < 3
          ? "讓夥伴披上披風"
          : "讓夥伴戴上皇冠",
  };
}
