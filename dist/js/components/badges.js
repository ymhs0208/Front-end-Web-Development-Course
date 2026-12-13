import { escapeHtml } from "../core/dom.js?v=20261212";
import { pixelIcon } from "./pixel-art.js?v=20261212";

const badgeArt = {
  step: {
    rim: "#eea57a",
    face: "#fff1d8",
    art: '<path d="M19 38c0-4 4-6 7-9 2-2 3-3 6-3s4 1 6 3c3 3 7 5 7 9 0 5-4 6-9 4l-4-1-4 1c-5 2-9 1-9-4Z" fill="#f39888"/><ellipse cx="22" cy="24" rx="3.2" ry="4.3" transform="rotate(-23 22 24)" fill="#f39888"/><ellipse cx="29" cy="20" rx="3.2" ry="4.3" fill="#f39888"/><ellipse cx="36" cy="20" rx="3.2" ry="4.3" fill="#f39888"/><ellipse cx="43" cy="24" rx="3.2" ry="4.3" transform="rotate(23 43 24)" fill="#f39888"/>',
  },
  star: {
    rim: "#edbc55",
    face: "#fff7d9",
    art: '<path d="m32 17 5 9 10 2-7 7 1 10-9-5-9 5 1-10-7-7 10-2Z" fill="#ffce62"/><path d="M27 32v1m10-1v1m-7 4q2 2 4 0" fill="none"/>',
  },
  shield: {
    rim: "#83bea4",
    face: "#edfae6",
    art: '<path d="M32 18c4 4 9 5 14 5v8c0 7-6 12-14 16-8-4-14-9-14-16v-8c5 0 10-1 14-5Z" fill="#77c4a0"/><circle cx="25" cy="25" r="4" fill="#f3cd9a"/><circle cx="39" cy="25" r="4" fill="#f3cd9a"/><path d="M22 34c0-5 5-8 10-8s10 3 10 8-4 7-10 7-10-2-10-7Z" fill="#f3cd9a"/><path d="M28 33v1m8-1v1m-6 2q2 2 4 0" fill="none"/>',
  },
  medal: {
    rim: "#ad9bdc",
    face: "#fff0fc",
    art: '<path d="m17 25 8 6 7-11 7 11 8-6-3 15H20Z" fill="#ffd268"/><path d="M20 40h24v4H20Z" fill="#ed9f56"/><path d="m32 31 3 3-3 3-3-3Z" fill="#f8949f"/>',
  },
};

export function badgeIcon(name) {
  if (["phone", "magnifier", "award"].includes(name)) return pixelIcon(name, { size: 5 });
  const { rim, face, art } = badgeArt[name] || badgeArt.star;
  return `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#413149" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="m18 39-7 20 10-4 5 7 6-15 6 15 5-7 10 4-7-20" fill="${rim}"/>
    <path d="M32 5c4 0 5 4 9 4s7-1 10 2 1 7 3 10 5 5 5 9-4 6-5 10 0 7-3 10-7 1-10 2-5 5-9 5-6-4-9-5-7 1-10-2-2-6-3-10-5-6-5-10 4-6 5-9 0-7 3-10 7-2 10-2 5-4 9-4Z" fill="${rim}"/>
    <circle cx="32" cy="31" r="19.5" fill="${face}"/>
    ${art}
  </svg>`;
}

export function rewardBadges(badges) {
  return `<ul class="reward-badges" role="list" aria-label="勳章清單">${badges.map((badge) => `<li class="reward-badge ${badge.earned ? "earned" : "waiting"}" data-badge-id="${escapeHtml(badge.id)}">
    <span class="reward-emblem" aria-hidden="true">${badgeIcon(badge.icon)}</span>
    <div class="reward-badge-copy"><h3>${escapeHtml(badge.title)}</h3>
      <span class="badge-state">${pixelIcon(badge.earned ? "check" : "lock", { size: 2 })}${badge.earned ? "已獲得" : "尚未獲得"}</span>
      ${!badge.earned ? `<p class="badge-requirement">${escapeHtml(badge.description)}</p>` : ""}
    </div>
  </li>`).join("")}</ul>`;
}
