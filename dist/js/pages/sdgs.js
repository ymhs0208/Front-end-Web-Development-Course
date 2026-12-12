// SDGs page: why this site exists and how each feature maps to SDG 3 and SDG 4.
// Opened from the cover's SDG link, so it starts with the SDG content itself.
export function sdgsPage() {
  return `<section class="visual-guide sdgs-page" aria-labelledby="sdgs-title">
    <div class="guide-intro">
      <div>
        <h1 id="sdgs-title">我們和 SDGs</h1>
        <p>SDGs 是聯合國在 2015 年提出的 17 項「永續發展目標」，希望在 2030 年以前，讓每個人都過得更健康、更有保障。金庫防爆特攻隊對應其中兩項：<strong>SDG 3 健康與福祉</strong>、<strong>SDG 4 優質教育</strong>。</p>
      </div>
    </div>

    <section class="guide-section sdgs-why" aria-labelledby="sdgs-why-title">
      <h2 id="sdgs-why-title">為什麼長輩需要防詐練習？</h2>
      <ul class="sdgs-why-list" role="list">
        <li><strong>容易被盯上</strong><span>詐騙集團常利用長輩對親友的信任、對手機操作不熟悉，以及怕麻煩家人的心理。</span></li>
        <li><strong>傷錢也傷心</strong><span>被騙不只失去積蓄，還常帶來自責和焦慮，甚至不敢告訴家人。</span></li>
        <li><strong>聽過不等於認得</strong><span>宣導聽完容易忘；先在安全的地方「被騙一次」，真的遇到時比較認得出來。</span></li>
      </ul>
    </section>

    <section class="guide-section" aria-labelledby="sdgs-goals-title">
      <h2 id="sdgs-goals-title">網站怎麼對應 SDGs？</h2>
      <ul class="guide-sdg-list" role="list">
        <li class="guide-sdg-card sdg-3">
          <p class="guide-sdg-tag">SDG 3 健康與福祉</p>
          <h3>守住錢，也守住心情</h3>
          <p class="sdgs-goal">目標：讓各年齡層的人都能健康生活。對應細項 <strong>3.4</strong>：促進心理健康與福祉。</p>
          <ul class="sdgs-points">
            <li>練習金是假的，答錯只扣遊戲裡的錢，練習時不用緊張。</li>
            <li>每題都附安全做法：先掛斷、回撥通訊錄裡的號碼、打 165 查證。</li>
            <li>答錯不責備，先看解析，再試一次，答對才過關。</li>
          </ul>
        </li>
        <li class="guide-sdg-card sdg-4">
          <p class="guide-sdg-tag">SDG 4 優質教育</p>
          <h3>活到老，學到老</h3>
          <p class="sdgs-goal">目標：讓每個人都有公平、好的學習機會，並推動終身學習。</p>
          <ul class="sdgs-points">
            <li><strong>4.4 數位技能</strong>：在 LINE 訊息、熟人來電、假購物網站三種情境裡，練習看出假網址、拒絕螢幕共享、回撥確認身分。</li>
            <li><strong>4.5 學習平等</strong>：提供國語、台語、客語朗讀與四段字體大小，照顧不熟國語或視力退化的長輩。</li>
            <li><strong>終身學習</strong>：「今日複習」依答題結果排時間，答錯的當天再練，答對的隔幾天再考，越熟隔越久。</li>
          </ul>
        </li>
      </ul>
    </section>

    <section class="guide-section" aria-labelledby="sdgs-map-title">
      <h2 id="sdgs-map-title">功能對照</h2>
      <ul class="sdgs-map" role="list">
        <li><span>三種詐騙情境模擬</span><strong>SDG 4.4</strong></li>
        <li><span>國語、台語、客語朗讀，四段字體</span><strong>SDG 4.5</strong></li>
        <li><span>今日複習（間隔複習）</span><strong>SDG 4 終身學習</strong></li>
        <li><span>遊戲練習金、答錯看解析</span><strong>SDG 3.4</strong></li>
        <li><span>答錯時的 165 防詐海報</span><strong>SDG 3.4</strong></li>
      </ul>
    </section>

    <aside class="sdgs-help" aria-labelledby="sdgs-help-title">
      <h2 id="sdgs-help-title">真的遇到可疑電話或訊息？</h2>
      <p>先不要匯款、不要給驗證碼。撥打 <strong>165 反詐騙諮詢專線</strong>問清楚；有立即危險請打 <strong>110</strong>。</p>
    </aside>

    <div class="sdgs-actions">
      <button type="button" class="guide-play" data-start="random">開始練習 <span aria-hidden="true">→</span></button>
    </div>
  </section>`;
}
