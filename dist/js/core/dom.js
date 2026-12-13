import { reducedMotion } from "../features/comfort.js";
export const $ = (selector) => document.querySelector(selector);

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

export function scrollToControl(element) {
  element?.scrollIntoView?.({ block: "center", behavior: reducedMotion() ? "instant" : "smooth" });
}
