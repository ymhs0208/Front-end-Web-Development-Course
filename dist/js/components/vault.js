import { pixelIcon } from "./pixel-art.js?v=20261212";

// Static by default. The lock and its surrounding sparks animate independently.
export function vaultArt() {
  return `<span class="vault-art" aria-hidden="true">
    <span class="vault-safe">
      <span class="vault-door"><span class="vault-dial">${pixelIcon("coin", { size: 3 })}</span></span>
    </span>
    <span class="vault-burst">${Array.from({ length: 10 }, (_, index) =>
      `<i style="--ray:${index * 36}deg"></i>`).join("")}</span>
  </span>`;
}
