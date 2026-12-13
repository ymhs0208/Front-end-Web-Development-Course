const query = "(prefers-reduced-motion: reduce)";
const key = "vault-comfort-v1";
let settings = {};
try {
  settings = JSON.parse(globalThis.localStorage?.getItem(key) || "{}") || {};
} catch {}

function systemReduced() {
  return !!globalThis.window?.matchMedia?.(query)?.matches;
}

export function reducedMotion() {
  return systemReduced() || settings.still === true;
}

export function mutedCalls() {
  return settings.quiet === true;
}

export function comfortControls() {
  return `<div class="comfort" role="group" aria-label="動畫與鈴聲">
    <label><input type="checkbox" data-comfort="still" ${reducedMotion() ? "checked" : ""} ${systemReduced() ? "disabled" : ""}>關閉動畫${systemReduced() ? "（依系統）" : ""}</label>
    <label><input type="checkbox" data-comfort="quiet" ${mutedCalls() ? "checked" : ""}>來電靜音</label>
  </div>`;
}

export function initComfort() {
  function sync() {
    const still = reducedMotion();
    document.documentElement.classList.toggle("no-motion", still);
    if (still) {
      for (const animation of document.getAnimations?.() || []) {
        if (animation.id.startsWith("game-motion:")) animation.cancel();
      }
    }
    const input = document.querySelector('[data-comfort="still"]');
    if (input && input.disabled !== systemReduced()) {
      input.closest(".comfort").outerHTML = comfortControls();
    }
  }
  sync();
  window.matchMedia?.(query)?.addEventListener?.("change", sync);
  document.addEventListener("change", ({ target }) => {
    const name = target.dataset.comfort;
    if (name !== "still" && name !== "quiet") return;
    settings = { ...settings, [name]: target.checked };
    try { localStorage.setItem(key, JSON.stringify(settings)); } catch {}
    sync();
  });
}
