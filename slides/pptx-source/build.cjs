// Build 金庫防爆特攻隊 as an editable, animated PPTX (11 slides, same content as slides/index.html).
//
//   NODE_PATH=<folder with pptxgenjs + jszip>/node_modules \
//     node build.cjs <pptx skill dir> slides/金庫防爆特攻隊＿銀髮防詐拆彈所＿簡報.pptx <assets folder from make_assets.py>
//
// Layout is authored in the HTML deck's 1920×1080 px space: P(px) = px / 144 inches on a 13.333" slide,
// and font sizes are px / 2 points. Animations are added by animate.cjs after the file is saved.
const path = require("path");
const pptxgen = require("pptxgenjs");
const [SKILL, OUT, ASSETS] = process.argv.slice(2);
const { applyTheme } = require(path.join(SKILL, "scripts/apply_theme.js"));
const { animate } = require("./animate.cjs");
const A = (f) => path.join(ASSETS, f);
const P = (px) => px / 144;
const F = (px) => px / 2;
// Speaker notes come from ../演講稿.md: the text under "## NN｜…" is slide NN's notes.
const fs = require("fs");
const SCRIPT = (() => {
  const body = fs.readFileSync(path.join(__dirname, "..", "演講稿.md"), "utf8").split("\n---\n")[1];
  const parts = body.split(/^## (\d\d)｜.*$/m);
  const notes = {};
  for (let i = 1; i < parts.length; i += 2) notes[Number(parts[i])] = parts[i + 1].trim().replace(/\n{2,}/g, "\n");
  return notes;
})();
const script = (n) => {
  if (!SCRIPT[n]) throw new Error(`演講稿.md has no section ${String(n).padStart(2, "0")}`);
  return SCRIPT[n];
};

const THEME = {
  name: "金庫防爆特攻隊",
  headFontFace: "Microsoft JhengHei",
  bodyFontFace: "Microsoft JhengHei",
  colors: {
    dk1: "1B1D3A", lt1: "FFFFFF", dk2: "3F57D9", lt2: "FFFAF0",
    accent1: "FFD23F", accent2: "FF8A1F", accent3: "3FBF6B", accent4: "E8463A",
    accent5: "2F7D32", accent6: "B3121F", hlink: "3F57D9", folHlink: "4A4F6A",
  },
};
const INK = "1B1D3A";
const NUM = "Arial Black";
const MUTED = "4A4F6A";
const RED = THEME.colors.accent4;
const YELLOW = THEME.colors.accent1;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "金庫防爆特攻隊";
pres.subject = "長輩友善的防詐練習網站";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// Fresh option objects every time (pptxgenjs mutates them).
const hardShadow = (px = 14) => ({ type: "outer", angle: 45, blur: 0, offset: F(px), color: INK, opacity: 1 });
const ink = (px = 6) => ({ color: C.text1, width: F(px) });

// =============== LAYOUTS ===============
const titlePh = (opts) => ({
  placeholder: {
    options: { name: "title", type: "title", margin: 0, bold: true, color: C.accent1, valign: "middle", ...opts },
    text: "標題",
  },
});
const numBox = () => ({ rect: { x: P(1700), y: P(52), w: P(124), h: P(62), fill: { color: C.text1 }, line: { type: "none" } } });
const slideNo = () => ({ x: P(1700), y: P(52), w: P(124), h: P(62), fontFace: NUM, fontSize: F(30), color: YELLOW, align: "center", valign: "middle", margin: 0 });
const chrome = () => [
  { rect: { x: P(96), y: P(48), w: P(330), h: P(70), fill: { color: C.accent1 }, line: ink(6), shadow: hardShadow(8) } },
  { image: { x: P(120), y: P(65), w: P(36), h: P(36), path: A("lock.png") } },
  { text: { text: "金庫防爆特攻隊", options: { x: P(170), y: P(48), w: P(250), h: P(70), margin: 0, fontSize: F(30), bold: true, color: C.text1, valign: "middle" } } },
  numBox(),
];
pres.defineSlideMaster({
  title: "COVER",
  background: { path: A("bg-grid.png") },
  objects: [titlePh({ x: P(120), y: P(226), w: P(1680), h: P(224), fontSize: F(176), align: "center" })],
});
pres.defineSlideMaster({
  title: "CLOSING",
  background: { path: A("bg-grid.png") },
  objects: [titlePh({ x: P(60), y: P(170), w: P(1280), h: P(170), fontSize: F(128), align: "center" })],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { path: A("bg-grid.png") },
  objects: [...chrome(), titlePh({ x: P(96), y: P(150), w: P(1600), h: P(150), fontSize: F(112), align: "left" })],
  slideNumber: slideNo(),
});
pres.defineSlideMaster({
  title: "STATEMENT",
  background: { path: A("bg-grid.png") },
  objects: chrome(),
  slideNumber: slideNo(),
});

// =============== HELPERS (positions in px) ===============
function box(s, name, x, y, w, h, fill, o = {}) {
  s.addShape(pres.shapes.RECTANGLE, {
    objectName: name, x: P(x), y: P(y), w: P(w), h: P(h), fill: { color: fill },
    line: o.line === 0 ? { type: "none" } : ink(o.line || 6),
    shadow: o.shadow === 0 ? undefined : hardShadow(o.shadow || 14),
  });
}
function txt(s, name, text, x, y, w, h, o = {}) {
  s.addText(text, {
    objectName: name, isTextBox: true, x: P(x), y: P(y), w: P(w), h: P(h), margin: 0,
    fontSize: F(o.size || 40), bold: o.bold !== false, color: o.color || C.text1,
    align: o.align || "left", valign: o.valign || "middle", fontFace: o.font, fit: "none",
    fill: o.fill ? { color: o.fill } : undefined,
    line: o.fill ? (o.line === 0 ? { type: "none" } : ink(o.line || 6)) : undefined,
    shadow: o.shadow ? hardShadow(o.shadow) : undefined,
  });
}
function img(s, name, file, x, y, w, h, alt) {
  s.addImage({ objectName: name, path: A(file), x: P(x), y: P(y), w: P(w), h: P(h), altText: alt || "" });
}
const title = (s, t) => s.addText(t, { placeholder: "title" });
const cloud = (s, name, x, y, w) => img(s, name, "cloud.png", x, y, w, w / 4);
const MASCOTS = [["cat", "橘貓"], ["shiba", "柴犬"], ["bear", "熊警官"]];
function street(s) {
  img(s, "台中街景", "taichung-street.png", 0, 597, 1920, 483, "台中像素街景");
  MASCOTS.forEach(([m, n], i) => img(s, n, `home-mascot-${m}.png`, 562 + i * 280, 770, 236, 236, n));
}
const mascotsIn = [["zoom", ["橘貓"], 0], ["zoom", ["柴犬"], 150], ["zoom", ["熊警官"], 300]];
const mascotsBob = [["bob", ["橘貓"], 0], ["bob", ["柴犬"], 200], ["bob", ["熊警官"], 400]];
// Animation plan per slide, in slide order. Step: { on: "auto"|"click"|"after", fx: [[effect, shapeNames, delayMs]] }
const PLAN = [];

// =============== 01 · COVER ===============
pres.addSection({ title: "開場" });
{
  const s = pres.addSlide({ masterName: "COVER", sectionTitle: "開場" });
  cloud(s, "雲1", 120, 110, 224); cloud(s, "雲2", 1584, 70, 176); cloud(s, "雲3", 1372, 330, 128);
  txt(s, "副標", [
    { text: "銀髮防詐拆彈所", options: { color: C.accent1, fontSize: F(48) } },
    { text: "｜長輩友善的防詐練習網站", options: { color: C.background1 } },
  ], 510, 104, 900, 94, { size: 36, align: "center", fill: INK, line: 0 });
  title(s, "金庫防爆特攻隊");
  txt(s, "標語", [
    { text: "認識詐騙，", options: { color: C.text1 } },
    { text: "保護你的錢", options: { color: C.text2 } },
  ], 600, 476, 720, 96, { size: 48, align: "center", fill: "FFFFFF", shadow: 8 });
  street(s);
  s.addNotes(script(1));
  PLAN.push([
    { on: "auto", fx: [["float", ["副標"], 0]] },
    { on: "after", fx: [["zoom", ["TITLE"], 0]] },
    { on: "after", fx: [["float", ["標語"], 0]] },
    { on: "after", fx: mascotsIn },
    { on: "after", fx: mascotsBob },
  ]);
}

// =============== 02 · TEAM ===============
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "開場" });
  title(s, "團隊分工");
  const members = [
    ["phone.png", "吳承誼", "詐騙電話模擬模組", "手機來電介面、語音播放、接聽與掛斷互動、情境判斷、答題結果回傳"],
    ["grid.png", "章惟善", "主網站與系統整合", "首頁設計、網站導覽、隨機出題引擎、錯題分析、自適應複習、模組整合"],
    ["line.png", "林冠廷", "LINE 詐騙模擬模組", "擬真聊天介面、分支劇情、互動選項、不同結局、答題結果回傳"],
    ["shop.png", "曾仁宥", "假購物網站模擬模組", "虛構購物網站、可疑資訊找碴、點擊互動、風險提示、答題結果回傳"],
  ];
  members.forEach(([icon, name, mod, items], i) => {
    const x = 96 + (i % 2) * 896, y = 350 + Math.floor(i / 2) * 330, n = i + 1;
    box(s, `組員${n}`, x, y, 832, 290, C.background2);
    img(s, `組員${n}圖示`, icon, x + 40, y + 40, 88, 88);
    txt(s, `組員${n}姓名`, name, x + 160, y + 30, 640, 80, { size: 60 });
    txt(s, `組員${n}模組`, mod, x + 160, y + 112, 640, 56, { size: 38, color: C.text2 });
    txt(s, `組員${n}工作`, items, x + 160, y + 174, 640, 100, { size: 30, color: MUTED, valign: "top" });
  });
  s.addNotes(script(2));
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    ...[1, 2, 3, 4].map((n) => ({ on: "click", fx: [["float", [`組員${n}`, `組員${n}姓名`, `組員${n}模組`, `組員${n}工作`], 0], ["zoom", [`組員${n}圖示`], 250]] })),
  ]);
}

// =============== 03 · STAT (pain point) ===============
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "開場" });
  title(s, "2025 年，全台被騙走");
  box(s, "總數卡", 96, 360, 1060, 470, C.background2);
  s.addText([
    { text: "893", options: { fontFace: NUM, fontSize: F(280) } },
    { text: "億元", options: { fontSize: F(120) } },
  ], { objectName: "總財損", isTextBox: true, x: P(152), y: P(390), w: P(960), h: P(300), margin: 0, bold: true, color: RED, valign: "bottom", fit: "none" });
  txt(s, "每天", [
    { text: "平均每天 ", options: {} },
    { text: "2.4 億", options: { color: RED } },
    { text: "，共 16.2 萬件", options: {} },
  ], 152, 720, 960, 70, { size: 44 });
  box(s, "高齡卡", 1220, 360, 604, 470, INK);
  txt(s, "高齡前言", "500 萬以上的假投資受害者", 1268, 400, 540, 60, { size: 38, color: C.background1 });
  s.addText([
    { text: "6", options: { fontFace: NUM, fontSize: F(200) } },
    { text: "成", options: { fontSize: F(110) } },
  ], { objectName: "六成", isTextBox: true, x: P(1268), y: P(470), w: P(520), h: P(230), margin: 0, bold: true, color: YELLOW, valign: "bottom", fit: "none" });
  txt(s, "高齡結尾", "是 60 歲以上", 1268, 720, 540, 80, { size: 52, color: C.background1 });
  txt(s, "資料來源", "資料來源：警政署 165 打詐儀錶板 2025 全年統計（台視新聞 2026/1/19）；刑事局 165 打詐儀錶板（自由時報 2026/12/11）",
    96, 925, 1728, 90, { size: 26, color: C.background1, shadow: 2, valign: "top" });
  s.addNotes(script(3));
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    { on: "click", fx: [["float", ["總數卡", "總財損"], 0], ["fade", ["每天"], 400]] },
    { on: "click", fx: [["zoom", ["高齡卡", "高齡前言", "六成", "高齡結尾"], 0]] },
    { on: "after", fx: [["fade", ["資料來源"], 0]] },
  ]);
}

// =============== 04 · PROBLEM ===============
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "開場" });
  title(s, "詐騙專挑長輩");
  const items = [["01", "信任親友", "冒充家人借錢"], ["02", "不熟手機", "看不出假網址"], ["03", "怕麻煩家人", "被騙不敢說"]];
  items.forEach(([n, h, p], i) => {
    const x = 96 + i * 595;
    box(s, `卡${i + 1}`, x, 380, 539, 330, C.background2);
    txt(s, `卡${i + 1}編號`, n, x + 48, 418, 200, 70, { size: 60, font: NUM, color: C.text2 });
    txt(s, `卡${i + 1}標題`, h, x + 48, 500, 460, 100, { size: 76 });
    txt(s, `卡${i + 1}說明`, p, x + 48, 610, 460, 60, { size: 40, color: MUTED });
  });
  box(s, "結論底", 96, 830, 1728, 150, C.text1, { line: 0, shadow: 0 });
  img(s, "愛心", "heart.png", 717, 869, 72, 72);
  txt(s, "結論", [
    { text: "傷錢，", options: { color: C.background1 } },
    { text: "也傷心", options: { color: C.accent1 } },
  ], 819, 830, 500, 150, { size: 64 });
  s.addNotes(script(4));
  const card = (i) => [`卡${i}`, `卡${i}編號`, `卡${i}標題`, `卡${i}說明`];
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    { on: "click", fx: [["float", card(1), 0]] },
    { on: "click", fx: [["float", card(2), 0]] },
    { on: "click", fx: [["float", card(3), 0]] },
    { on: "click", fx: [["zoom", ["結論底", "愛心", "結論"], 0]] },
  ]);
}

// =============== 05 · CORE IDEA ===============
{
  const s = pres.addSlide({ masterName: "STATEMENT", sectionTitle: "開場" });
  cloud(s, "雲1", 140, 240, 192); cloud(s, "雲2", 1516, 800, 224);
  const big = { size: 220, color: C.accent1, align: "center", shadow: 12 };
  txt(s, "聽過", "聽過", 340, 220, 500, 280, big);
  txt(s, "不等於", "≠", 875, 275, 170, 170, { size: 130, font: NUM, color: C.background1, align: "center", fill: RED, shadow: 8 });
  txt(s, "認得", "認得", 1080, 220, 500, 280, big);
  txt(s, "核心想法", "先在這裡「被騙一次」", 480, 580, 960, 140, { size: 80, align: "center", fill: YELLOW });
  txt(s, "說明", "用假錢練習，真的遇到就認得出來", 260, 780, 1400, 80, { size: 48, color: C.background1, align: "center", shadow: 4 });
  s.addNotes(script(5));
  PLAN.push([
    { on: "auto", fx: [["float", ["聽過"], 0], ["zoom", ["不等於"], 300], ["float", ["認得"], 600]] },
    { on: "click", fx: [["zoom", ["核心想法"], 0]] },
    { on: "after", fx: [["fade", ["說明"], 0]] },
  ]);
}

// =============== 06 · THREE SCENARIOS ===============
pres.addSection({ title: "網站功能" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "網站功能" });
  title(s, "三種常見詐騙");
  const cards = [
    ["LINE 訊息", "投票、客服、高薪工作", "8FE0A8", "line.png", "cat"],
    ["熟人來電", "接起來後，怎麼應對", "9FD3FF", "phone.png", "shiba"],
    ["假購物網站", "找出可疑的地方", "FFC58A", "shop.png", "bear"],
  ];
  cards.forEach(([h, p, tint, icon, m], i) => {
    const x = 96 + i * 595, n = i + 1;
    box(s, `卡${n}`, x, 370, 539, 530, C.background2);
    box(s, `卡${n}色塊`, x, 370, 539, 300, tint, { shadow: 0 });
    txt(s, `卡${n}關數`, "3 關", x + 26, 396, 100, 50, { size: 30, color: C.background1, align: "center", fill: INK, line: 0 });
    img(s, `卡${n}圖示`, icon, x + 417, 396, 96, 96);
    img(s, `卡${n}角色`, `home-mascot-${m}.png`, x + 134, 403, 270, 270);
    txt(s, `卡${n}標題`, h, x + 40, 700, 470, 100, { size: 72 });
    txt(s, `卡${n}說明`, p, x + 40, 805, 470, 60, { size: 40, color: MUTED });
  });
  s.addNotes(script(6));
  const card = (n) => [`卡${n}`, `卡${n}色塊`, `卡${n}關數`, `卡${n}標題`, `卡${n}說明`];
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    ...[1, 2, 3].map((n) => ({ on: "click", fx: [["float", card(n), 0], ["zoom", [`卡${n}角色`], 250], ["zoom", [`卡${n}圖示`], 400]] })),
  ]);
}

// =============== 07 · GAME RULE ===============
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "網站功能" });
  title(s, "用假錢練習");
  const steps = [
    ["coin.png", "$1,000", C.text1, "領我的錢包"],
    ["cross.png", "−100", RED, "答錯扣錢"],
    ["check.png", "PASS", THEME.colors.accent5, "答對才過關"],
  ];
  const xs = [96, 729, 1362];
  steps.forEach(([icon, num, color, h], i) => {
    const x = xs[i], n = i + 1;
    box(s, `步驟${n}`, x, 370, 461, 430, C.background2);
    img(s, `步驟${n}圖示`, icon, x + 158, 410, 144, 144);
    txt(s, `步驟${n}數字`, num, x, 570, 461, 120, { size: 96, font: NUM, color, align: "center" });
    txt(s, `步驟${n}文字`, h, x, 695, 461, 80, { size: 56, align: "center" });
  });
  img(s, "箭頭1", "arrow.png", 587, 549, 112, 72);
  img(s, "箭頭2", "arrow.png", 1220, 549, 112, 72);
  txt(s, "提醒", [
    { text: "答錯不責備，", options: { color: C.background1 } },
    { text: "先看解析再試一次", options: { color: C.accent1 } },
  ], 556, 900, 808, 100, { size: 48, align: "center", fill: INK, line: 0 });
  s.addNotes(script(7));
  const st = (n) => [`步驟${n}`, `步驟${n}數字`, `步驟${n}文字`];
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    { on: "click", fx: [["float", st(1), 0], ["zoom", ["步驟1圖示"], 250]] },
    { on: "click", fx: [["fade", ["箭頭1"], 0], ["float", st(2), 200], ["zoom", ["步驟2圖示"], 450]] },
    { on: "click", fx: [["fade", ["箭頭2"], 0], ["float", st(3), 200], ["zoom", ["步驟3圖示"], 450]] },
    { on: "click", fx: [["zoom", ["提醒"], 0]] },
  ]);
}

// =============== 08 · SPACED REVIEW ===============
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "網站功能" });
  title(s, "越熟，隔越久");
  txt(s, "副標", "「今日複習」自動排時間", 96, 296, 1200, 66, { size: 44, color: C.background1, shadow: 4 });
  const bars = [["當天", null, 150], ["3", "天", 200], ["7", "天", 240], ["14", "天", 280], ["30", "天", 320]];
  bars.forEach(([num, unit, h], i) => {
    const x = 96 + i * 351, y = 790 - h, n = i + 1;
    const fill = i === 0 ? RED : i === 4 ? YELLOW : THEME.colors.lt2;
    box(s, `柱${n}`, x, y, 323, h, fill, { shadow: 8 });
    if (i === 0) {
      txt(s, `柱${n}文字`, num, x, y, 323, h, { size: 64, color: C.background1, align: "center" });
    } else {
      s.addText([
        { text: num, options: { fontFace: NUM, fontSize: F(84), breakLine: true } },
        { text: unit, options: { fontSize: F(40) } },
      ], { objectName: `柱${n}文字`, isTextBox: true, x: P(x), y: P(y), w: P(323), h: P(h - 24), margin: 0, bold: true, color: C.text1, align: "center", valign: "bottom", fit: "none" });
    }
  });
  txt(s, "左標", "答錯 → 當天再練", 96, 815, 860, 70, { size: 44, color: C.background1, shadow: 4 });
  txt(s, "右標", "答對 → 越隔越久", 964, 815, 860, 70, { size: 44, color: C.background1, align: "right", shadow: 4 });
  box(s, "進度條", 96, 904, 1728, 24, INK, { line: 0, shadow: 0 });
  s.addShape(pres.shapes.LINE, { objectName: "進度虛線", x: P(104), y: P(916), w: P(1712), h: 0, line: { color: C.accent1, width: 8, dashType: "dash" } });
  s.addNotes(script(8));
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0], ["fade", ["副標"], 300]] },
    { on: "click", fx: [["float", ["柱1", "柱1文字"], 0], ["fade", ["左標"], 200]] },
    { on: "click", fx: [2, 3, 4, 5].map((n, i) => ["float", [`柱${n}`, `柱${n}文字`], i * 200]).concat([["fade", ["右標", "進度條", "進度虛線"], 800]]) },
  ]);
}

// =============== 09 · SENIOR FRIENDLY ===============
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "網站功能" });
  title(s, "看得清，聽得懂");
  box(s, "字體卡", 96, 390, 832, 560, C.background2);
  img(s, "放大鏡", "magnifier.png", 152, 438, 80, 80);
  txt(s, "字體標題", "四段字體", 256, 428, 620, 100, { size: 64 });
  [[72, "大字"], [104, "更大"], [144, "特大"], [196, "最大"]].forEach(([size, label], i) => {
    const x = 152 + i * 180;
    txt(s, `字${i + 1}`, "字", x, 600, 180, 240, { size, align: "center", valign: "bottom" });
    txt(s, `字${i + 1}標籤`, label, x, 855, 180, 50, { size: 32, color: MUTED, align: "center" });
  });
  box(s, "朗讀卡", 992, 390, 832, 560, C.background2);
  img(s, "喇叭", "speaker.png", 1048, 438, 87, 80);
  txt(s, "朗讀標題", "三種語言朗讀", 1160, 428, 620, 100, { size: 64 });
  [["國語", YELLOW], ["台語", "8FE0A8"], ["客語", "FFC58A"]].forEach(([l, c], i) => {
    txt(s, `語言${i + 1}`, l, 1048 + i * 249, 640, 221, 200, { size: 64, align: "center", fill: c, shadow: 8 });
  });
  s.addNotes(script(9));
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    { on: "click", fx: [["float", ["字體卡", "放大鏡", "字體標題"], 0]].concat([1, 2, 3, 4].map((n, i) => ["zoom", [`字${n}`, `字${n}標籤`], 300 + i * 200])) },
    { on: "click", fx: [["float", ["朗讀卡", "喇叭", "朗讀標題"], 0]].concat([1, 2, 3].map((n, i) => ["zoom", [`語言${n}`], 300 + i * 200])) },
  ]);
}

// =============== 10 · SDGs ===============
pres.addSection({ title: "SDGs 與結語" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "SDGs 與結語" });
  title(s, "對應 SDGs");
  const goals = [
    { n: "3", name: "健康與福祉", color: THEME.colors.accent5, icon: "heart.png", big: "守住錢，也守住心情", chip: "C8EFC9",
      rows: [["3.4", "心理健康：練習不緊張"], ["3.4", "不怕犯錯：答錯只扣遊戲幣"], ["3.4", "安全求助：每題附 165 做法"]] },
    { n: "4", name: "優質教育", color: THEME.colors.accent6, icon: "book.png", big: "活到老，學到老", chip: "FFD0D3",
      rows: [["4.4", "數位技能：認出假網址"], ["4.5", "學習平等：三語朗讀、大字"], ["4", "終身學習：間隔複習，越學越熟"]] },
  ];
  goals.forEach((g, i) => {
    const x = 96 + i * 896, k = `SDG${g.n}`;
    box(s, `${k}卡`, x, 350, 832, 650, C.background2);
    box(s, `${k}色塊`, x, 350, 832, 180, g.color, { shadow: 0 });
    txt(s, `${k}編號`, g.n, x + 40, 365, 110, 150, { size: 120, font: NUM, color: C.background1, align: "center" });
    txt(s, `${k}小字`, "SDG", x + 170, 385, 300, 40, { size: 30, color: C.background1 });
    txt(s, `${k}名稱`, g.name, x + 170, 425, 520, 80, { size: 60, color: C.background1 });
    img(s, `${k}圖示`, g.icon, x + 696, 392, 96, 96);
    txt(s, `${k}重點`, g.big, x + 44, 570, 744, 90, { size: 64 });
    g.rows.forEach(([c, t], r) => {
      const y = 700 + r * 92;
      txt(s, `${k}標籤${r + 1}`, c, x + 44, y + 8, 116, 56, { size: 34, align: "center", fill: g.chip, line: 4, shadow: 0 });
      txt(s, `${k}項目${r + 1}`, t, x + 184, y, 620, 72, { size: 40 });
    });
  });
  s.addNotes(script(10));
  const head = (k) => [`${k}卡`, `${k}色塊`, `${k}編號`, `${k}小字`, `${k}名稱`, `${k}圖示`, `${k}重點`];
  const rows = (k) => [1, 2, 3].map((r, i) => ["float", [`${k}標籤${r}`, `${k}項目${r}`], 300 + i * 200]);
  PLAN.push([
    { on: "auto", fx: [["float", ["TITLE"], 0]] },
    { on: "click", fx: [["float", head("SDG3"), 0], ...rows("SDG3")] },
    { on: "click", fx: [["float", head("SDG4"), 0], ...rows("SDG4")] },
  ]);
}

// =============== 11 · CLOSING ===============
{
  const s = pres.addSlide({ masterName: "CLOSING", sectionTitle: "SDGs 與結語" });
  cloud(s, "雲1", 80, 44, 176); cloud(s, "雲2", 1150, 56, 150);
  title(s, "一起守住長輩的錢");
  txt(s, "開始練習", "開始練習 →", 420, 370, 520, 100, { size: 64, align: "center", fill: YELLOW });
  txt(s, "網址", "ymhs0208.github.io/Front-end-Web-Development-Course", 60, 500, 1280, 46, { size: 30, color: C.background1, align: "center", shadow: 3 });
  box(s, "QR卡", 1400, 96, 380, 440, "FFFFFF");
  img(s, "QR碼", "qr.png", 1434, 130, 312, 312, "網站 QR 碼：ymhs0208.github.io/Front-end-Web-Development-Course");
  txt(s, "QR說明", "手機掃我試玩", 1400, 456, 380, 60, { size: 34, align: "center" });
  street(s);
  s.addNotes(script(11));
  PLAN.push([
    { on: "auto", fx: [["zoom", ["TITLE"], 0]] },
    { on: "after", fx: [["float", ["開始練習"], 0], ["fade", ["網址"], 300], ["zoom", ["QR卡", "QR碼", "QR說明"], 500]] },
    { on: "after", fx: mascotsIn },
    { on: "after", fx: mascotsBob },
  ]);
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  await animate(OUT, PLAN);
  console.log("wrote", OUT);
})();
