// Subtle pointer effect for the pixel theme: a soft glow on the sky grid that follows the mouse,
// and a few pixels of parallax for the home-page clouds. Mouse only; off for reduced motion.
export function initPointerFx() {
  const media = globalThis.window?.matchMedia;
  if (!media) return;
  if (!media("(pointer: fine)").matches || media("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  let frame = 0;
  let x = -999;
  let y = -999;
  const apply = () => {
    frame = 0;
    root.style.setProperty("--mx", `${x}px`);
    root.style.setProperty("--my", `${y}px`);
    root.style.setProperty("--px-par-x", ((x / window.innerWidth) * 2 - 1).toFixed(3));
    root.style.setProperty("--px-par-y", ((y / window.innerHeight) * 2 - 1).toFixed(3));
  };
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = window.requestAnimationFrame(apply);
  }, { passive: true });
  document.addEventListener("pointerleave", () => {
    x = -999;
    y = -999;
    if (!frame) frame = window.requestAnimationFrame(apply);
  });
  root.classList.add("has-pointer-fx");
}
