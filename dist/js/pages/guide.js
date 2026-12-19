import { demoContent } from "../features/demo.js";
import { guideSteps } from "../components/guide-steps.js?v=20261212";
import { STARTING_MONEY, WRONG_ANSWER_PENALTY, formatMoney } from "../core/money.js?v=welcome-wallet";

export function guide() {
  return `<section class="visual-guide" aria-labelledby="guide-title">
    <div class="guide-intro">
      <img class="guide-host" src="assets/home-mascot-shiba.webp" width="384" height="384" alt="">
      <div>
        <h1 id="guide-title">試玩與說明</h1>
        <p>用生活情境練習防詐，不用填資料或付錢。</p>
      </div>
      <a class="guide-play" href="#practice">選練習主題 <span aria-hidden="true">→</span></a>
    </div>

    <section class="guide-section demo" aria-labelledby="demo-title">
      <h2 id="demo-title">試玩一題，不扣我的錢包</h2>
      <div class="demo-panel">${demoContent()}</div>
    </section>
    <section class="guide-section" aria-labelledby="guide-steps-title">
      <h2 id="guide-steps-title">怎麼玩？</h2>
      ${guideSteps()}
      <details class="guide-speech">
        <summary>玩到一半可以先休息嗎？</summary>
        <div class="guide-speech-body">
          <p>玩三題練習時按「返回」，再按「先休息，回首頁」。保留這個分頁，稍後按「繼續練習」就能接著玩。另開一輪會取代原來的練習。</p>
          <p>主題闖關答對就過關。還沒答對時離開，下次從這一關的開頭再玩。</p>
        </div>
      </details>
    </section>



    <details class="guide-speech">
      <summary>怎麼放大字或聽朗讀？</summary>
      <div class="guide-speech-body">
        <p>首頁勾選「關閉動畫」可看靜態畫面。勾選「來電靜音」可關閉模擬電話和訊息提示音，仍可使用朗讀。</p>
        <p>在首頁的「字體大小」選擇適合的大小，也可以打開頁首的「字體與朗讀」。</p>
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
      <summary>我的錢包怎麼算？</summary>
      <div class="guide-speech-body">
        <p>一開始就有 <strong>${formatMoney(STARTING_MONEY)}</strong> 在我的錢包。所有主題和隨機練習共用這筆錢。</p>
        <p>答錯一次扣 <strong>${formatMoney(WRONG_ANSWER_PENALTY)}</strong>，重玩已過的關卡不扣款。</p>
        <p>錢用完會補回 ${formatMoney(STARTING_MONEY)}，正在玩的主題從第 1 關重來。</p>
      </div>
    </details>

    <section class="guide-section guide-sdg" id="sdg" aria-labelledby="guide-sdg-title">
      <h2 id="guide-sdg-title">為什麼做這個網站？</h2>
      <p class="guide-sdg-lead">碰到可疑訊息時，先停一下，再查證。這裡可以放心試，答錯了也能再練。</p>
      <ul class="guide-sdg-list" role="list">
        <li class="guide-sdg-card sdg-3">
          <p class="guide-sdg-tag">SDG 3 健康與福祉</p>
          <h3>守住錢，也守住心情</h3>
          <p>用我的錢包裡的假錢體驗常見騙局。答錯時，看圖解、聽說明，學會下次怎麼做。</p>
        </li>
        <li class="guide-sdg-card sdg-4">
          <p class="guide-sdg-tag">SDG 4 優質教育</p>
          <h3>活到老，學到老</h3>
          <p>字體可以放大，也可以選國語、台語或客語朗讀，照自己的步調練習。</p>
        </li>
      </ul>
      <a class="guide-sdg-more" href="#sdgs">看完整的 SDGs 說明 <span aria-hidden="true">›</span></a>
    </section>
  </section>`;
}
