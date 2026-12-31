/* ---------------------------------------------------------------------------
   온리원 라이브 10일 무료체험 안내 페이지 — 무쿠키 방문 집계 (GoatCounter)
   ---------------------------------------------------------------------------
   이 페이지에서만 쓰는 독립 스크립트입니다. (/, /kr/ 페이지와 공유하지 않음)

   - GoatCounter (https://www.goatcounter.com) 무료 플랜 · 쿠키 0 · 개인정보 0
   - 사이트 코드: solofinanceos  (https://solofinanceos.goatcounter.com/count)

   집계 제외(자가 점검/내부 방문) — 아래 중 하나라도 해당하면 요청을 보내지 않습니다.
     - navigator.webdriver === true   (자동화 도구 / QA 브라우저)
     - 주소에 ?notrack=1 또는 #notrack
     - localStorage.sfos_notrack === '1'
     - localhost / 127.0.0.1 / file:

   보내는 값
     - 페이지뷰 1회: 페이지 경로(/solofinanceos-resources/kr/onlyone/)
     - CTA 클릭:    이벤트 replyalba_onlyone_click
                     (전용 링크 https://replyalba.com/pt/JBOoOfHCyA 를 여는 버튼·배너)
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  var ENDPOINT = 'https://solofinanceos.goatcounter.com/count';
  var CLICK_EVENT = 'replyalba_onlyone_click';

  function optedOut() {
    try {
      if (window.localStorage && window.localStorage.getItem('sfos_notrack') === '1') return true;
    } catch (e) { /* 저장소가 막혀 있으면 무시 */ }
    if (/(?:^|[?&])notrack=1(?:&|$)/.test(window.location.search || '')) return true;
    if (/^#notrack(?:$|[&#])/.test(window.location.hash || '')) return true;
    return false;
  }

  function isSelfTest() {
    if (navigator.webdriver === true) return true;
    if (optedOut()) return true;
    var host = window.location.hostname || '';
    if (!host || host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:') return true;
    return false;
  }

  var SELF_TEST = isSelfTest();
  var state = { configured: true, selfTest: SELF_TEST, sent: [] };
  window.ONLYONE_ANALYTICS_STATE = state;

  if (SELF_TEST) return;

  window.goatcounter = {
    no_onload: true,   // 페이지뷰는 아래에서 한 번만 직접 보냄
    no_events: true,   // 클릭은 아래에서 직접 붙임
    allow_local: false,
    allow_frame: false,
    path: function () { return window.location.pathname || '/'; }
  };

  var queue = [];
  var ready = false;

  function send(vars) {
    if (!window.goatcounter || typeof window.goatcounter.count !== 'function') return;
    window.goatcounter.count(vars);
    state.sent.push(vars.path);
  }

  function track(vars) {
    if (ready) send(vars);
    else queue.push(vars);
  }

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.setAttribute('data-goatcounter', ENDPOINT);
  script.addEventListener('load', function () {
    ready = true;
    while (queue.length) send(queue.shift());
  });
  document.head.appendChild(script);

  // 페이지뷰 1회 (GoatCounter 자체 세션 중복 제거에 맡김)
  track({ path: window.location.pathname || '/', title: document.title, event: false });

  // CTA 클릭 — 전용 링크를 여는 모든 버튼·배너
  function onClick(ev) {
    var el = ev.target;
    var a = el && el.closest ? el.closest('a[data-track]') : null;
    if (!a) return;
    if ((a.getAttribute('data-track') || '').trim() !== CLICK_EVENT) return;
    track({
      path: CLICK_EVENT,
      title: '온리원 10일 무료체험 CTA → 리플알바 전용 링크',
      event: true,
      no_session: true   // 세션과 무관하게 클릭마다 집계
    });
  }

  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);   // 가운데 클릭 · 새 탭
})();
