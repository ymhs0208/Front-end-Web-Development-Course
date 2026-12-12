// Taiwanese (台語) wording for the phone-call practice.
// The Taiwanese TTS reads Chinese characters with Taiwanese pronunciations, so Mandarin text
// ("不要", "是誰", "給") comes out wrong. These lines are written in 台語漢字 instead and were
// checked against the romanization the TTS service returns. Keep the same order as the
// Mandarin options / branchResponses in questions.js.
export const taigiQuestions = {
  l4: {
    text: "喂，你臆看覓我是啥人？著啦，是我花花啦！我換新的號碼矣。阮老爸這馬佇急診，愛先納兩萬八，你先借我，今暗就還你。毋通敲我舊的號碼，彼支歹去矣，拜託你這馬就匯入去我予你的戶頭。",
    options: [
      "先匯一屑仔錢，看伊有收著無。",
      "叫伊加講幾句，聽聲若親像伊就相信。",
      "先共電話切掉，敲通訊錄內底原本存的號碼確認。",
    ],
    branchResponses: [
      "你一匯一屑仔錢，對方閣講：我遮猶未看著，閣匯一擺試看覓。錢較少嘛是真正匯出去，袂當證明伊是啥人。",
      "對方講話足緊、閣帶哭聲，聽起來若親像真正是花花，一直催你緊匯錢。聲音真像袂當做證明，嘛有可能是電腦做出來的假聲。",
      "你共電話切掉了後，敲通訊錄內花花原本的號碼，花花講伊根本無換號碼，嘛無欲借錢。",
    ],
    explain: "先共電話切掉，毋通匯錢。用你原本存的電話、平常的家族群組，抑是共同的親情朋友，另外揣本人確認。毋通敲對方予你的新號碼，嘛毋通用匯一屑仔錢、聽聲音抑是問私人代誌來確認身分。",
  },
  l5: {
    text: "喂，是我啦，你聽袂出來喔？我佇台北辦代誌，皮包佮手機仔攏予人偷提去矣，這是共店家借的電話。你先匯一萬予我坐車轉去。若無相信，你問我啊，阮較早做伙去佗位𨑨迌？",
    options: [
      "聲音佮講話的款攏真像，就先匯一萬箍。",
      "問伊生日抑是做伙的回憶，若答著就當做是本人。",
      "毋通靠聲音抑是問問題，先共電話切掉，閣用通訊錄原本的號碼揣本人。",
    ],
    branchResponses: [
      "干焦靠熟似的聲音就匯錢，有可能予電腦做出來的假聲抑是剪接過的錄音騙去；一萬箍匯出去就真歹提轉來。",
      "生日、稱呼佮做伙的回憶，有可能予人臆著、佇網路看著，抑是套話問出來，袂當證明伊是啥人。",
      "你共電話切掉，用通訊錄原本的號碼揣著本人，伊好好佇厝，根本無去台北。",
    ],
    explain: "毋通因為聲音真像、私人代誌答會出來，抑是號碼看起來若正常的市內電話，就匯錢。電話切掉了後，用原本存的電話抑是本來就有的聯絡方式，另外揣本人確認。",
  },
  l6: {
    text: "是我花花啦，手機仔歹去，用公司的電話敲的，所以無顯示號碼。阮老爸佇急診，你毋通共厝裡的人講，干焦賰十分鐘，照我予你的戶名匯就好，拜託！",
    options: [
      "共電話切掉，用家族群組抑是共同的親情朋友另外確認。",
      "伊知影我的小名，應該是本人，照戶名匯錢。",
      "請伊留一个電話，敲過去確認了後才匯錢。",
    ],
    branchResponses: [
      "你共電話切掉，透過家族群組佮共同的親情朋友確認，花花個老爸根本無入院。",
      "知影你的小名袂當證明身分；錢匯出去了後，對方閣有可能講無收著，叫你閣匯。",
      "對方留的電話，猶原是仝一陣毋知影身分的人咧接，敲過去袂算是真正的確認。",
    ],
    explain: "毋通替敲電話來的人保守祕密，嘛毋通用對方予的電話確認。電話切掉了後，用平常本來就有的聯絡方式確認，先毋通匯錢、毋通予任何資料。若已經匯錢矣，隨聯絡銀行，閣敲一六五。",
  },
};

// Fixed prompts. {number} and {name} are filled in by the caller.
export const taigiPhrases = {
  ringNumber: "有人敲電話來矣！號碼是{number}，無佇通訊錄內底。請揤手機仔頂懸青色的接受，聽看覓對方講啥物。",
  ringHidden: "有人敲電話來矣！無顯示號碼。請揤手機仔頂懸青色的接受，聽看覓對方講啥物。",
  ringContact: "{name}敲電話來矣，是通訊錄內底的人。請揤手機仔頂懸青色的接受。",
  declined: "你揤拒絕矣。對方隨閣敲來矣，請小等一下。",
  again: "對方閣敲第二擺矣。這擺請揤綠色的接受，接起來聽看對方按怎講，才決定欲按怎做。",
  ask: "你會按怎做？",
  correct: "答著矣！",
  wrong: "答毋著。",
  safe: "安全的做法是：",
  declinedPass: "答著矣！你連紲兩擺拒絕生份的電話。對方連開喙的機會都無，詐騙就無法度開始。毋捌的號碼、無顯示號碼，會使先莫接；真正有急事的熟似人，會用你捌的方式閣揣你。若是接起來，安全的做法是：",
};

// Phone numbers must be read digit by digit: "0933 587 487" → "空九三三，五八七，四八七".
const DIGITS = ["空", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
export function taigiDigits(number = "") {
  return String(number)
    .trim()
    .split(/\s+/)
    .map((group) => group.replace(/\d/g, (digit) => DIGITS[Number(digit)]))
    .join("，");
}
