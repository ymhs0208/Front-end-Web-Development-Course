// Original pixel-art sprites (icons, characters, street scene) drawn as crisp SVG rectangles.
// Each sprite is a list of equal-length rows; every letter is one pixel colour, "." is transparent.
const PALETTE = {
  k: "#1b1d3a", // outline
  w: "#ffffff",
  y: "#ffd23f",
  o: "#ff8a1f",
  r: "#e8463a",
  p: "#ff9fb2",
  g: "#3fbf6b",
  t: "#23865a",
  b: "#3d5ad8",
  l: "#9fd3ff",
  d: "#5b6075",
  n: "#9a6a43",
  s: "#f3d3a8",
  a: "#e8a54b",
  m: "#8e5bd6",
  c: "#2fb3a8",
};

export function sprite(rows, { size = 4, title = "", className = "pixel-sprite", palette = PALETTE } = {}) {
  const width = rows[0].length;
  const rects = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < width) {
      const colour = row[x];
      if (colour === ".") {
        x += 1;
        continue;
      }
      let run = 1;
      while (row[x + run] === colour) run += 1;
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${palette[colour] || colour}"/>`);
      x += run;
    }
  });
  const label = title ? ` role="img" aria-label="${title}"` : ' aria-hidden="true"';
  return `<svg class="${className}" viewBox="0 0 ${width} ${rows.length}" width="${width * size}" height="${rows.length * size}" shape-rendering="crispEdges"${label}>${rects.join("")}</svg>`;
}

export const ICONS = {
  flag: [
    ".kk.........",
    ".kwkkkkkkkk.",
    ".kwkyyyyykk.",
    ".kwkywwyk...",
    ".kwkywkyyk..",
    ".kwkyyyyykk.",
    ".kwkkkkkkkk.",
    ".kwk........",
    ".kwk........",
    ".kwk........",
    "kkkkk.......",
    "kkkkk.......",
  ],
  coin: [
    "...kkkkkk...",
    "..kyyyyyyk..",
    ".kyywwyyyyk.",
    "kyywyyyyyyok",
    "kyyyykkyyyok",
    "kyyykyyyyyok",
    "kyyyykkyyyok",
    "kyyyyyykyyok",
    "kyyyykkyyyok",
    ".kyyyyyyyok.",
    "..kooooook..",
    "...kkkkkk...",
  ],
  lock: [
    "...kkkkkk...",
    "..kk....kk..",
    "..k......k..",
    "..k......k..",
    "kkkkkkkkkkkk",
    "kyyyyyyyyyyk",
    "kyyyykkyyyyk",
    "kyyyykkyyyyk",
    "kyyyyykyyyyk",
    "kyyyyyyyyyyk",
    "kooooooooook",
    "kkkkkkkkkkkk",
  ],
  check: [
    "kkkkkkkkkkkk",
    "kggggggggggk",
    "kggggggggwgk",
    "kgggggggwwgk",
    "kgwgggggwggk",
    "kgwwgggwwggk",
    "kggwwgwwgggk",
    "kgggwwwggggk",
    "kggggwgggggk",
    "kggggggggggk",
    "kttttttttttk",
    "kkkkkkkkkkkk",
  ],
  phone: [
    "..kkkkkkkk..",
    "..kwwwwwwk..",
    "..kbbbbbbk..",
    "..kbllllbk..",
    "..kblbblbk..",
    "..kbllllbk..",
    "..kbbbbbbk..",
    "..kbggggbk..",
    "..kbggggbk..",
    "..kbbbbbbk..",
    "..kwwkkwwk..",
    "..kkkkkkkk..",
  ],
  line: [
    ".kkkkkkkkkk.",
    "kggggggggggk",
    "kgwwwwwwwwgk",
    "kggggggggggk",
    "kgwwwwwwgggk",
    "kggggggggggk",
    "kggggggggggk",
    ".kkkggkkkkk.",
    "...kgk......",
    "...kk.......",
    "............",
    "............",
  ],
  shop: [
    "....kkkk....",
    "...k....k...",
    "...k....k...",
    "kkkkkkkkkkkk",
    "kooooooooook",
    "koowoooowook",
    "kooooooooook",
    "kooooooooook",
    "kooyyyyyyook",
    "kooooooooook",
    "krrrrrrrrrrk",
    "kkkkkkkkkkkk",
  ],
  award: [
    "...kkkk.....",
    "..kyyyyk....",
    ".kkkkkkkkkk.",
    "knnnnnnnnnnk",
    "knnnnnnkkkkk",
    "knnnnnkyyyyk",
    "knnnnnkyykyk",
    "knnnnnkyyyyk",
    "knnnnnnkkkkk",
    "knnnnnnnnnnk",
    "knnnnnnnnnnk",
    "kkkkkkkkkkkk",
  ],
  play: [
    "............",
    "..kk........",
    "..kyk.......",
    "..kyyk......",
    "..kyyyk.....",
    "..kyyyyk....",
    "..kyyyyk....",
    "..kyyyk.....",
    "..kyyk......",
    "..kyk.......",
    "..kk........",
    "............",
  ],
  help: [
    ".kkkkkkkkkk.",
    "kbbbbbbbbbbk",
    "kbbbwwwwbbbk",
    "kbbwwbbwwbbk",
    "kbbbbbbwwbbk",
    "kbbbbbwwbbbk",
    "kbbbbwwbbbbk",
    "kbbbbwwbbbbk",
    "kbbbbbbbbbbk",
    "kbbbbwwbbbbk",
    "kbbbbbbbbbbk",
    ".kkkkkkkkkk.",
  ],
  magnifier: [
    "..kkkk......",
    ".kllllk.....",
    "klwwlllk....",
    "klwllllk....",
    "kllllllk....",
    "kllllllk....",
    ".kllllkyk...",
    "..kkkkkyyk..",
    "......kyyyk.",
    ".......kyyok",
    "........kok.",
    ".........k..",
  ],
  grid: [
    "kkkkk..kkkkk",
    "kyyyk..koook",
    "kyyyk..koook",
    "kyyyk..koook",
    "kkkkk..kkkkk",
    "............",
    "............",
    "kkkkk..kkkkk",
    "kgggk..kbbbk",
    "kgggk..kbbbk",
    "kgggk..kbbbk",
    "kkkkk..kkkkk",
  ],
};
ICONS.review = ICONS.play;

const CLOUD = [
  "....wwww........",
  "..wwwwwwww..ww..",
  ".wwwwwwwwwwwwww.",
  "wwwwwwwwwwwwwwww",
];

export function pixelIcon(name, { size = 4, title = "" } = {}) {
  return sprite(ICONS[name] || ICONS.grid, { size, title, className: `pixel-sprite pixel-icon pixel-icon-${name}` });
}

export function pixelCloud(size = 6) {
  return sprite(CLOUD, { size, className: "pixel-sprite pixel-cloud" });
}

// Layer the pixel mascots over the Taichung street illustration.
export function pixelStreet() {
  const backdrop = `<img class="pixel-street-bg" src="assets/taichung-street-clear-sky.webp"
    width="2020" height="778"
    alt="" loading="lazy" decoding="async">`;
  const mascots = [
    { id: "cat", name: "橘貓", prop: "line", line: "先別急著點，跟我一起看清楚。" },
    { id: "shiba", name: "柴犬", prop: "phone", line: "先掛斷，再打給你認識的人。" },
    { id: "bear", name: "熊警官", prop: "magnifier", line: "太便宜？我陪你多看一眼。" },
  ].map(({ id, name, prop, line }) => `<button type="button" class="pixel-character" data-mascot="${id}"
    data-mascot-name="${name}" data-mascot-line="${line}" aria-label="和${name}打招呼" aria-pressed="false">
    <img src="assets/home-mascot-${id}.webp" width="384" height="384" alt="" loading="lazy" decoding="async" />
    <span class="pixel-character-prop" aria-hidden="true">${pixelIcon(prop)}</span>
  </button>`).join("");
  return `<div class="pixel-street">
    ${backdrop}
    <p class="pixel-street-dialogue" hidden><strong></strong><span></span></p>
    <div class="pixel-street-queue" role="group" aria-label="街景角色">${mascots}</div>
    <span class="visually-hidden pixel-street-announcement" role="status" aria-atomic="true"></span>
  </div>`;
}
