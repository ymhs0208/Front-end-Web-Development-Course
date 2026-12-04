import { guideSteps } from "../components/guide-steps.js?v=default-random";
import { STARTING_MONEY, WRONG_ANSWER_PENALTY, formatMoney } from "../core/money.js?v=welcome-wallet";

export function guide() {
  return `<section class="visual-guide" aria-labelledby="guide-title">
    <div class="guide-intro">
      <div>
        <h1 id="guide-title">使用說明</h1>
        <p>用生活情境練習防詐，不用填資料或付錢。</p>
      </div>
      <a class="guide-play" href="#practice">選練習主題 <span aria-hidden="true">→</span></a>
    </div>

    <section class="guide-section" aria-labelledby="guide-steps-title">
      <h2 id="guide-steps-title">怎麼玩？</h2>
      ${guideSteps()}
    </section>

    <details class="guide-speech">
      <summary>怎麼放大字或聽朗讀？</summary>
      <div class="guide-speech-body">
        <p>打開頁首的「字體與朗讀」，就能選字體大小。</p>
        <p>想聽這一頁，按「朗讀」。在關卡裡，可以按畫面上的朗讀按鈕。再按一次就能停止。</p>
        <p>想讓題目自動唸出，在「自動朗讀」選國語、台語或客語。</p>
        <p>台語和客語需要網路。語音服務只會收到朗讀的文字，作答紀錄留在這個裝置。</p>
        <p>客語使用四縣腔。</p>
        <div class="guide-speech-links" aria-label="語音來源" role="group">
          <a href="https://huggingface.co/spaces/tbdavid2019/Taiwanese-tts" target="_blank" rel="noopener noreferrer">台語語音服務（另開視窗）</a>
          <a href="https://huggingface.co/spaces/united-link/taiwanese-hakka-tts" target="_blank" rel="noopener noreferrer">客語語音服務（另開視窗）</a>
        </div>
      </div>
    </details>
    <details class="guide-speech guide-wallet">
      <summary>練習金怎麼算？</summary>
      <div class="guide-speech-body">
        <p>第一次領 <strong>${formatMoney(STARTING_MONEY)}</strong>。所有主題和隨機練習共用這筆錢。</p>
        <p>答錯一次扣 <strong>${formatMoney(WRONG_ANSWER_PENALTY)}</strong>，重玩已過的關卡不扣款。</p>
        <p>錢用完會補回 ${formatMoney(STARTING_MONEY)}，正在玩的主題從第 1 關重來。</p>
      </div>
    </details>
  </section>`;
}
