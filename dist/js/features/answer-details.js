import { scrollToControl } from "../core/dom.js?v=20261212";
import { stopSpeech } from "./accessibility.js?v=20261212b";

function openPoster(figure) {
  const dialog = document.createElement("dialog");
  dialog.className = "poster-viewer";
  dialog.setAttribute("aria-label", "防詐騙海報");
  dialog.innerHTML = `<div class="poster-controls">
    <button type="button" data-smaller>－ 縮小</button>
    <button type="button" data-larger>＋ 放大</button>
    <button type="button" data-return autofocus>關閉</button>
  </div>
  <div class="poster-viewport" tabindex="0" aria-label="防詐海報，可捲動查看"></div>`;
  const viewport = dialog.querySelector(".poster-viewport");
  const image = figure.querySelector("img").cloneNode();
  image.loading = "eager";
  viewport.append(image);
  // Attaching the dialog to its own explanation also removes it on navigation.
  figure.append(dialog);
  const smaller = dialog.querySelector("[data-smaller]");
  const larger = dialog.querySelector("[data-larger]");
  const setZoom = (factor) => {
    const width = Math.min(viewport.clientWidth, 900);
    const size = Math.max(width, Math.min(1800, Math.round(image.clientWidth * factor)));
    image.style.width = size > width ? size + "px" : "";
    smaller.disabled = size <= width;
    larger.disabled = size >= 1800;
  };
  smaller.onclick = () => setZoom(0.75);
  larger.onclick = () => setZoom(1.33);
  dialog.querySelector("[data-return]").onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.remove();
    figure.querySelector("[data-zoom-poster]")?.focus({ preventScroll: true });
  };
  dialog.showModal();
  smaller.disabled = true;
}

export function initAnswerDetails() {
  document.addEventListener("click", (event) => {
    const zoom = event.target.closest("[data-zoom-poster], .answer-poster > img");
    if (zoom) {
      openPoster(zoom.closest(".answer-poster"));
      return;
    }
    const fold = event.target.closest("[data-close-explanation]");
    if (!fold) return;
    stopSpeech();
    const details = fold.closest("details");
    details.open = false;
    const actions = details.parentElement.querySelector(".answer-summary-actions");
    const target = actions?.querySelector("button") || details.querySelector("summary");
    target.focus({ preventScroll: true });
    scrollToControl(target);
  });
}
