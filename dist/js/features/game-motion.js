import { reducedMotion } from "./comfort.js";
const easing = "cubic-bezier(.22,.72,.26,1)";

const effects = {
  enter: { duration: 240, frames: [{ opacity: .9 }, { opacity: 1 }] },
  highlight: { duration: 850, frames: [{ outline: "4px solid #df9600", outlineOffset: "2px" }, { outline: "4px solid transparent", outlineOffset: "2px" }] },
  confirm: { duration: 360, frames: [{ scale: ".9" }, { scale: "1.05", offset: .58 }, { scale: "1" }] },
  cue: { duration: 470, frames: [{ translate: "0 0" }, { translate: "7px 0", offset: .55 }, { translate: "0 0" }] },
  settle: { duration: 260, frames: [{ scale: ".91" }, { scale: "1.04", offset: .65 }, { scale: "1" }] },
  charge: { duration: 350, frames: [{ scale: ".15 1", transformOrigin: "left center" }, { scale: "1 1", transformOrigin: "left center" }] },
};

// Animate only the pieces that explain where the player is or what just happened.
const scenes = {
  home: [
    [".home-wallet .pixel-icon-coin", "confirm", 0, 180],
    [".campaign-track .passed", "charge", 65, 100, 9],
    [".home-intro, .home-start", "enter", 46],
    [".home-shortcuts a", "enter", 30, 65],
    [".home-start .start-arrow", "cue", 0, 260],
  ],
  practice: [
    [".practice-screen > .ios-title", "enter"],
    [".practice-screen .ios-tile", "enter", 36, 35],
    [".practice-screen .ios-tile-icon", "settle", 36, 120],
    [".mission-scene img", "settle", 95, 80],
    [".mission-meter .is-cleared", "charge", 50, 150, 9],
  ],
  map: [
    [".level-board-meter .is-cleared", "charge", 110],
    [".level-result-badge", "settle"],
    [".levels-head", "enter"],
    [".levels-theme-illustration", "settle", 0, 80],
    [".level-board-head", "enter", 0, 35],
    [".level-node", "enter", 40, 58],
    [".level-node[data-just-unlocked] .level-number", "confirm", 0, 155],
  ],
  rewards: [
    [".results-summary, .score-card", "enter", 36],
    [".results-victory .pixel-icon", "confirm", 0, 140],
    [".results-mascot img", "settle", 0, 100],
    [".results-progress-track .is-filled", "charge", 34, 80, 9],
    [".results-badges", "enter", 0, 104],
  ],
  guide: [
    [".guide-host", "settle"],
    [".guide-intro", "enter"],
    [".guide-step", "enter", 38, 35],
    [".guide-wallet", "enter", 0, 130],
  ],
  mistakes: [
    [".mistakes-page .results-summary, .mistake-card, .review-intro li", "enter", 42],
    [".review-host", "settle", 0, 85],
    [".review-card-status .pixel-icon, .review-intro .pixel-icon", "confirm", 58, 140],
  ],
  sdgs: [
    [".guide-intro, .sdgs-why-list li, .guide-sdg-card", "enter", 40],
    [".sdgs-host, .sdgs-why-list .pixel-icon", "settle", 65, 75],
  ],
  challenge: [
    [".line-chat-incoming:not(:has(~ .line-chat-incoming)) .line-chat-incoming-bubble, .line-chat-system-note", "highlight"],
    [".reading-copy, .shop-task", "enter"],
    [".support-call-choices, .line-chat-job-stage, .shop-device", "enter", 24],
    [".line-job-menu-overlay .line-job-menu-action, .shop-choice", "enter", 26],
  ],
  call: [
    [".iphone-screen, .support-call-main", "enter"],
    [".call-sim-panel > .call-panel-title, .call-panel-said, .call-choice, .support-call-incoming-actions, .support-call-active-controls", "enter", 25],
  ],
  result: [
    [".answer-partner", "settle", 0, 50],
    [".answer-summary-reason, .answer-summary-safety", "enter", 80, 120],
    [".wrong-answer-explanation > h2, .support-call-result > h2, .line-job-explanation-page > h1", "enter"],
    [".answer-summary-actions, .wrong-answer-explanation > p, .wrong-answer-explanation > .level-retry", "enter", 26, 28],
  ],
  cleared: [
    [".answer-partner, .round-art img", "confirm", 0, 80],
    [".answer-summary-safety", "enter", 0, 160],
    [".round-list li", "enter", 90, 170],
    [".answer-summary-actions, .round-scene h1", "enter", 28, 35],
  ],
  dialog: [
    [".bankrupt-dialog", "enter"],
  ],
  discovery: [
    [".shop-spot[data-just-inspected].is-flag .shop-spot-badge, .shop-counter-meter .is-found:not(:has(~ .is-found))", "confirm"],
  ],
};

const lastScene = new WeakMap();

function greetWhenVisible(root) {
  const street = root.querySelector(".pixel-street");
  if (!street) return;
  if (!globalThis.IntersectionObserver) {
    street.classList.add("is-greeting");
    return;
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .28) return;
    street.classList.add("is-greeting");
    observer.disconnect();
  }, { threshold: .28 });
  observer.observe(street);
  return observer;
}

export function playSceneMotion(root, scene, key = scene) {
  if (!root) return;
  const tracks = scenes[scene];
  const previous = lastScene.get(root);
  if (scene !== "discovery" && previous?.scene === scene && previous.key === key) return;
  if (scene !== "discovery") previous?.observer?.disconnect();

  if (!Array.isArray(tracks) || reducedMotion() || !root.querySelectorAll) {
    if (scene !== "discovery") lastScene.delete(root);
    return;
  }
  if (scene !== "discovery") {
    const observer = scene === "home" ? greetWhenVisible(root) : undefined;
    lastScene.set(root, { scene, key, observer });
  }

  for (const [selector, effect, stagger = 0, start = 0, limit = 6] of tracks) {
    const { duration, frames } = effects[effect];
    Array.from(root.querySelectorAll(selector)).slice(0, limit).forEach((node, index) => {
      if (typeof node.animate !== "function") return;
      const animation = node.animate(frames, {
        duration,
        delay: start + index * stagger,
        easing,
        fill: "backwards",
      });
      animation.id = `game-motion:${scene}`;
    });
  }
}
