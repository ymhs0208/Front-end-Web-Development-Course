import { taigiDictionary, taigiTemplates, taigiWordRules } from "../data/taigi-dictionary.js?v=20261212";

// Text that is already written in Taiwanese starts with this invisible marker and is sent as-is.
export const TAIGI_READY = "⁣";
export function markTaigi(text) {
  return `${TAIGI_READY}${text}`;
}

const DIGIT_WORDS = ["空", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const CLASSIFIERS = /^[个個通粒題次本工項張擺關]/;

// 990 → 九百九十, 1000 → 一千, 2 + classifier → 兩.
export function taigiNumber(value, { beforeClassifier = false } = {}) {
  let number = Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(number)) return String(value);
  if (number === 2 && beforeClassifier) return "兩";
  if (number === 0) return "零";
  const units = [[10000, "萬"], [1000, "千"], [100, "百"], [10, "十"]];
  let words = "";
  let needZero = false;
  for (const [size, unit] of units) {
    const digit = Math.floor(number / size);
    number %= size;
    if (digit) {
      if (needZero) words += "零";
      // 200 → 兩百, 2000 → 兩千, 20000 → 兩萬 (Taiwanese); 20 stays 二十.
      const word = digit === 2 && size >= 100 ? "兩" : DIGIT_WORDS[digit];
      words += (size === 10 && digit === 1 && !words ? "" : word) + unit;
      needZero = false;
    } else if (words) needZero = true;
  }
  if (number) words += (needZero ? "零" : "") + DIGIT_WORDS[number];
  return words;
}

// Phone numbers and hotlines are read digit by digit.
export function taigiDigits(value) {
  return String(value).replace(/\d/g, (digit) => DIGIT_WORDS[Number(digit)]);
}

function speakNumbers(text) {
  return text
    .replace(/NT\$\s*([\d,]+)/g, (_, amount) => `${taigiNumber(amount)}箍`)
    .replace(/新台幣\s*([\d,]+)\s*元/g, (_, amount) => `新台幣${taigiNumber(amount)}箍`)
    .replace(/([\d,]+)\s*元/g, (_, amount) => `${taigiNumber(amount)}箍`)
    .replace(/(\d+)\s*%/g, (_, amount) => `百分之${taigiNumber(amount)}`)
    .replace(/\b(165|110|119)\b/g, (_, hotline) => taigiDigits(hotline))
    .replace(/0\d[\d\s-]{6,}\d/g, (phone) => taigiDigits(phone.replace(/[\s-]+/g, "，")))
    .replace(/(\d+)\s*(?=([^\d\s]?))/g, (match, digits, next, offset, whole) => {
      // 第2 → 第二 (ordinal); 2个 → 兩个 (count).
      const ordinal = /第\s*$/.test(whole.slice(0, offset));
      return taigiNumber(digits, { beforeClassifier: !ordinal && CLASSIFIERS.test(next || "") });
    });
}

const ruleMap = new Map([
  // Protect words whose parts would otherwise be swapped.
  ["個人", "個人"], ["說明", "說明"], ["按鈕", "鈕仔"], ["存在", "存在"], ["實在", "實在"], ["正在", "當咧"], ["還有", "猶有"],
  ...taigiWordRules,
]);
const rulePattern = new RegExp([...ruleMap.keys()].sort((a, b) => b.length - a.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");

const entries = taigiDictionary
  .map(([mandarin, taigi]) => [mandarin.trim(), taigi.trim()])
  .filter(([mandarin]) => mandarin)
  .sort((a, b) => b[0].length - a[0].length);

// Split text into translated / untranslated pieces, replacing dictionary phrases longest first.
function translatePieces(text) {
  let pieces = [{ text, done: false }];
  const splitBy = (find, replace) => {
    const next = [];
    for (const piece of pieces) {
      if (piece.done || !find(piece.text)) {
        next.push(piece);
        continue;
      }
      next.push(...replace(piece.text));
    }
    pieces = next;
  };
  for (const [pattern, template] of taigiTemplates) {
    splitBy(
      (value) => new RegExp(pattern.source).test(value),
      (value) => {
        const out = [];
        let last = 0;
        for (const match of value.matchAll(new RegExp(pattern.source, "g"))) {
          if (match.index > last) out.push({ text: value.slice(last, match.index), done: false });
          const spoken = template.replace(/\$(\d)/g, (_, group, offset) =>
            taigiNumber(match[Number(group)], {
              beforeClassifier: !template.slice(0, offset).endsWith("第") && CLASSIFIERS.test(template.slice(offset + 2)),
            }));
          out.push({ text: spoken, done: true });
          last = match.index + match[0].length;
        }
        if (last < value.length) out.push({ text: value.slice(last), done: false });
        return out;
      },
    );
  }
  for (const [mandarin, taigi] of entries) {
    splitBy(
      (value) => value.includes(mandarin),
      (value) => value.split(mandarin).flatMap((part, index) => (index ? [{ text: taigi, done: true }, { text: part, done: false }] : [{ text: part, done: false }])),
    );
  }
  return pieces;
}

// Turn any Mandarin text from the site into Taiwanese wording the TTS can pronounce correctly.
export function toTaigiText(text = "") {
  const value = String(text);
  if (value.startsWith(TAIGI_READY)) return value.slice(TAIGI_READY.length);
  return translatePieces(value)
    .map((piece) => (piece.done ? piece.text : speakNumbers(piece.text).replace(rulePattern, (word) => ruleMap.get(word))))
    .join("")
    .replace(/[⚠✓✗👀💬📞🪙💸]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
