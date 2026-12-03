export const $ = (selector) => document.querySelector(selector);

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

export function scrollToControl(element) {
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView?.({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
}
