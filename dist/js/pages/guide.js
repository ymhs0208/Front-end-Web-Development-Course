import { guideSteps } from "../components/guide-steps.js?v=20261212";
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

    <section class="guide-section guide-sdg" id="sdg" aria-labelledby="guide-sdg-title">
      <h2 id="guide-sdg-title">為什麼做這個網站？</h2>
      <p class="guide-sdg-lead">詐騙讓很多長輩一夕之間失去積蓄，也帶來自責、焦慮和家庭爭執。我們希望用不花錢、不怕犯錯的練習，讓長輩先在這裡「被騙一次」，真的遇到時就認得出來。這個網站對應聯合國永續發展目標（SDGs）：</p>
      <ul class="guide-sdg-list" role="list">
        <li class="guide-sdg-card sdg-3">
          <p class="guide-sdg-tag">SDG 3 健康與福祉</p>
          <h3>守住錢，也守住心情</h3>
          <p>對應細項 3.4「促進心理健康與福祉」。被騙常造成財產損失、憂鬱和焦慮；先練習辨識詐騙，可以降低受害風險，讓長輩安心生活。</p>
        </li>
        <li class="guide-sdg-card sdg-4">
          <p class="guide-sdg-tag">SDG 4 優質教育</p>
          <h3>活到老，學到老</h3>
          <p>對應細項 4.4「數位技能」：學會看出假網址、拒絕螢幕共享、回撥通訊錄確認身分。</p>
          <p>對應細項 4.5「弱勢族群的教育平等」：提供國語、台語、客語朗讀，四段字體大小，照顧不熟國語或視力退化的長輩。</p>
          <p>呼應目標 4「終身學習」：用遊戲方式練習，並依答題結果安排複習，答錯的當天再練，答對的隔久一點再練。</p>
          <p><a class="guide-sdg-more" href="#sdgs">看完整的 SDGs 說明 <span aria-hidden="true">›</span></a></p>
        </li>
      </ul>
    </section>

    <details class="guide-speech">
      <summary>怎麼放大字或聽朗讀？</summary>
      <div class="guide-speech-body">
        <p>首頁的「字太小？」可以直接換字體大小，也可以打開頁首的「字體與朗讀」。</p>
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
