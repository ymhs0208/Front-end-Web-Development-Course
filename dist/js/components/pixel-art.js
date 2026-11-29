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

// Three original elders waiting in line: grandma cat, grandpa shiba, bear police officer.
export const CHARACTERS = {
  cat: [
    "..k........k..",
    ".kok......kok.",
    ".koookkkkoook.",
    "kooooooooooook",
    "kowwwoooowwwok",
    "kowkwoooowkwok",
    "kowwwoppowwwok",
    "koooookkoooook",
    ".kooooooooook.",
    "..kkkkkkkkkk..",
    ".kmmmmwwmmmmk.",
    "kmmmmmwwmmmmmk",
    "kmmkmmwwmmkmmk",
    "kmmkmmwwmmkmmk",
    ".kkkmmmmmmkkk.",
    "..kddk..kddk..",
  ],
  shiba: [
    ".k..........k.",
    ".kak......kak.",
    ".kaak....kaak.",
    ".kaaakkkkaaak.",
    "kaaaaaaaaaaaak",
    "kaakaaaaaakaak",
    "kawwwwkkwwwwak",
    "kawwwwwwwwwwak",
    ".kawwwkkwwwak.",
    "..kkkkkkkkkk..",
    ".kcccccccccck.",
    "kcccccyyccccck",
    "kcckcccccckcck",
    "kcckcccccckcck",
    ".kkkddddddkkk.",
    "..kddk..kddk..",
  ],
  bear: [
    "...kkkkkkkk...",
    "..kbbbbbbbbk..",
    ".kbbbbyybbbbk.",
    "kkkkkkkkkkkkkk",
    "knnnnnnnnnnnnk",
    "knnknnnnnnknnk",
    "knnnnssssnnnnk",
    "knnnnskksnnnnk",
    ".knnnssssnnnk.",
    "..kkkkkkkkkk..",
    ".kbbbbbbbbbbk.",
    "kbbbbyybbbbbbk",
    "kbbkbbbbbbkbbk",
    "kbbkbbbbbbkbbk",
    ".kkkbbbbbbkkk.",
    "..kddk..kddk..",
  ],
};

const CLOUD = [
  "....wwww........",
  "..wwwwwwww..ww..",
  ".wwwwwwwwwwwwww.",
  "wwwwwwwwwwwwwwww",
];

export function pixelIcon(name, { size = 4, title = "" } = {}) {
  return sprite(ICONS[name] || ICONS.grid, { size, title, className: `pixel-sprite pixel-icon pixel-icon-${name}` });
}

export function pixelCharacter(name, { size = 6 } = {}) {
  return sprite(CHARACTERS[name], { size, className: `pixel-sprite pixel-character pixel-character-${name}` });
}

export function pixelCloud(size = 6) {
  return sprite(CLOUD, { size, className: "pixel-sprite pixel-cloud" });
}

// A pixel Taipei street: skyline with Taipei 101, a road, and three elders queueing with phones.
export function pixelStreet() {
  const buildings = [
    [0, 14, 10, "#2f9e57"], [10, 20, 8, "#3bb56a"], [18, 10, 9, "#2f9e57"], [27, 16, 7, "#45c276"],
    [52, 13, 10, "#3bb56a"], [62, 19, 8, "#2f9e57"], [70, 12, 9, "#45c276"], [79, 17, 9, "#3bb56a"],
    [88, 11, 8, "#2f9e57"], [96, 15, 10, "#45c276"], [106, 21, 8, "#3bb56a"], [114, 13, 14, "#2f9e57"],
  ];
  const ground = 30;
  const rects = buildings.map(([x, h, w, fill]) => {
    const windows = [];
    for (let wy = ground - h + 2; wy < ground - 2; wy += 3)
      for (let wx = x + 1; wx < x + w - 1; wx += 3) windows.push(`<rect x="${wx}" y="${wy}" width="1" height="1" fill="#d8ffd9"/>`);
    return `<rect x="${x}" y="${ground - h}" width="${w}" height="${h}" fill="${fill}"/><rect x="${x}" y="${ground - h}" width="${w}" height="1" fill="#1b1d3a" opacity=".35"/>${windows.join("")}`;
  });
  // Taipei 101: stacked segments.
  const tower = [];
  tower.push(`<rect x="41" y="1" width="1" height="4" fill="#1b1d3a"/>`);
  for (let i = 0; i < 7; i += 1) tower.push(`<rect x="${38 - (i % 2)}" y="${4 + i * 3}" width="${7 + (i % 2) * 2}" height="3" fill="${i % 2 ? "#2fa866" : "#36c079"}"/><rect x="${38 - (i % 2)}" y="${4 + i * 3}" width="${7 + (i % 2) * 2}" height="1" fill="#1b1d3a" opacity=".35"/>`);
  tower.push(`<rect x="36" y="25" width="11" height="5" fill="#2fa866"/>`);
  const road = `<rect x="0" y="${ground}" width="128" height="10" fill="#59607d"/><rect x="0" y="${ground}" width="128" height="1" fill="#ffd23f"/>${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 8 + 2}" y="${ground + 6}" width="4" height="1" fill="#e9ecf5"/>`).join("")}`;
  const sky = `<svg class="pixel-street-bg" viewBox="0 0 128 40" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">${rects.join("")}${tower.join("")}${road}</svg>`;
  const queue = `<div class="pixel-street-queue" aria-hidden="true">${pixelCharacter("cat")}${pixelCharacter("shiba")}${pixelCharacter("bear")}</div>`;
  return `<div class="pixel-street">${sky}${queue}</div>`;
}
