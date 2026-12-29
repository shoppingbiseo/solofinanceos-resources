/* ---------------------------------------------------------------------------
   SoloFinanceOS Resource Hub — privacy-friendly, cookie-free analytics
   ---------------------------------------------------------------------------
   GoatCounter (https://www.goatcounter.com) — aggregate counts only.
   No cookies, no localStorage writes, no fingerprinting, no personal data.

   Config lives in assets/links.js (public, not a secret):
     window.SOLO_ANALYTICS = { goatcounter: "https://<code>.goatcounter.com/count" }
   While that string is empty this file makes NO network request at all.

   Self-test / internal traffic exclusion — any ONE of these skips counting:
     - navigator.webdriver === true      (Playwright QA, 24h guard engine)
     - localStorage.sfos_notrack === '1'
     - URL has ?notrack=1  or  #notrack
     - localhost / 127.0.0.1 / file:

   UTM pass-through (runs on its own, also when counting is off):
     UTM parameters on the hub URL (utm_source, utm_medium, utm_campaign,
     utm_term, utm_content) are copied onto every outbound checkout link
     (buy.polar.sh / polar.sh/checkout, shonster147.gumroad.com) so the
     campaign reaches the checkout session. Query values the link already
     carries (e.g. ?discount_code=…) are kept. Opt-out (?notrack=1,
     #notrack, localStorage.sfos_notrack='1') stops the pass-through too.
     Links that are not checkout links are untouched.

   Events (GoatCounter "events"):
     m1_click                     Featured M1 CTA (Polar checkout, $19)
     hub_outbound_polar/<key>     en | kr | jp | uk | kit | team5 | team15
     hub_outbound_gumroad/en      Gumroad EN edition
     hub_outbound_soomgo/<key>    Soomgo profile (KR page: profile)
     hub_affiliate_click/<key>    freshbooks | kit | zapier
     hub_outbound_pinterest       Pinterest profile link in the footer
     resource_download/<file>     any link to a downloadable file (.pdf, .xlsx …)
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  var cfg = window.SOLO_ANALYTICS || {};
  var endpoint = typeof cfg.goatcounter === 'string' ? cfg.goatcounter.trim() : '';
  var CONFIGURED = /^https:\/\/[a-z0-9-]+\.goatcounter\.com\/count$/.test(endpoint);

  function hasOptOut() {
    try {
      if (window.localStorage && window.localStorage.getItem('sfos_notrack') === '1') return true;
    } catch (e) { /* storage blocked — ignore */ }
    var search = window.location.search || '';
    if (/(?:^|[?&])notrack=1(?:&|$)/.test(search)) return true;   // ?notrack=1
    var hash = window.location.hash || '';
    if (/^#notrack(?:$|[&#])/.test(hash)) return true;            // #notrack
    return false;
  }

  function isSelfTest() {
    if (navigator.webdriver === true) return true;               // Playwright / headless QA
    if (hasOptOut()) return true;
    var host = window.location.hostname || '';
    if (!host || host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:') return true;
    return false;
  }

  /* ---------------------------------------------------------------------
     UTM pass-through — hub URL → outbound checkout link
     --------------------------------------------------------------------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var CHECKOUT_LINK = /^https:\/\/(?:buy\.polar\.sh\/|polar\.sh\/checkout\/|shonster147\.gumroad\.com\/)/i;

  function readIncomingUtm() {
    var found = {};
    var search = window.location.search || '';
    if (search.length < 2) return found;
    var parts = search.substring(1).split('&');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var at = parts[i].indexOf('=');
      var k = at < 0 ? parts[i] : parts[i].slice(0, at);
      var v = at < 0 ? '' : parts[i].slice(at + 1);
      try { k = decodeURIComponent(k); } catch (e) { continue; }
      if (UTM_KEYS.indexOf(k) === -1) continue;
      try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { /* keep raw value */ }
      if (v) found[k] = v;
    }
    return found;
  }

  var INCOMING_UTM = hasOptOut() ? {} : readIncomingUtm();

  function applyUtm() {
    var keys = Object.keys(INCOMING_UTM);
    if (!keys.length) return 0;
    var nodes = document.querySelectorAll('a[href]');
    var changed = 0;
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      var href = a.getAttribute('href') || '';
      if (!CHECKOUT_LINK.test(href)) continue;
      try {
        var u = new URL(href, window.location.href);
        for (var j = 0; j < keys.length; j++) u.searchParams.set(keys[j], INCOMING_UTM[keys[j]]);
        var next = u.toString();
        if (next !== href) { a.setAttribute('href', next); changed++; }
      } catch (e) { /* keep the original link */ }
    }
    return changed;
  }

  var SELF_TEST = isSelfTest();
  var UTM_APPLIED = applyUtm();
  window.SOLO_ANALYTICS_STATE = {
    configured: CONFIGURED,
    selfTest: SELF_TEST,
    sent: [],
    utm: INCOMING_UTM,
    utmApplied: UTM_APPLIED
  };

  // Not configured yet, or a self-test visit: load nothing, send nothing.
  if (!CONFIGURED || SELF_TEST) return;

  // GoatCounter settings must be set before count.js loads.
  window.goatcounter = {
    no_onload: true,   // we send the pageview ourselves, once, and only when allowed
    no_events: true,   // we bind our own click tracking
    allow_local: false,
    allow_frame: false,
    // One clean path for the single-page hub. Campaign parameters (utm_*)
    // stay in location.search and are grouped under Campaigns by GoatCounter.
    path: function () { return window.location.pathname || '/'; }
  };

  var queue = [];
  var ready = false;

  function send(vars) {
    if (!window.goatcounter || typeof window.goatcounter.count !== 'function') return;
    window.goatcounter.count(vars);
    window.SOLO_ANALYTICS_STATE.sent.push(vars.path);
  }

  function track(vars) {
    if (ready) send(vars);
    else queue.push(vars);
  }

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.setAttribute('data-goatcounter', endpoint);
  script.addEventListener('load', function () {
    ready = true;
    while (queue.length) send(queue.shift());
  });
  document.head.appendChild(script);

  // Pageview — one per load (GoatCounter's own 8-hour session dedupes reloads).
  track({ path: window.location.pathname || '/', title: document.title, event: false });

  function eventFor(a) {
    var href = a.getAttribute('href') || '';
    var kind = (a.getAttribute('data-track') || '').trim();
    var id = (a.getAttribute('data-track-id') || '').trim();
    if (!kind) {
      // Fallback for future downloadable files: .pdf, .xlsx, .csv, .zip …
      if (/\.(pdf|xlsx|xls|csv|zip|docx|pptx|numbers)(\?|#|$)/i.test(href)) kind = 'resource_download';
      else return null;
    }
    if (kind === 'm1_click') {
      return { path: 'm1_click', title: 'M1 featured CTA → Polar checkout ($19)' };
    }
    if (kind === 'resource_download') {
      var file = href.split(/[?#]/)[0].split('/').pop() || 'file';
      return { path: 'resource_download/' + file, title: 'Download: ' + file };
    }
    if (kind === 'hub_outbound_polar') {
      return { path: 'hub_outbound_polar/' + (id || 'other'), title: 'Polar checkout: ' + (id || 'other') };
    }
    if (kind === 'hub_outbound_gumroad') {
      return { path: 'hub_outbound_gumroad/' + (id || 'en'), title: 'Gumroad checkout: ' + (id || 'en') };
    }
    if (kind === 'hub_outbound_soomgo') {
      return { path: 'hub_outbound_soomgo/' + (id || 'profile'), title: 'Soomgo profile: ' + (id || 'profile') };
    }
    if (kind === 'hub_affiliate_click') {
      return { path: 'hub_affiliate_click/' + (id || 'other'), title: 'Affiliate link: ' + (id || 'other') };
    }
    if (kind === 'hub_outbound_pinterest') {
      return { path: 'hub_outbound_pinterest', title: 'Pinterest profile' };
    }
    return { path: kind, title: (a.textContent || '').trim().slice(0, 120) };
  }

  function onClick(ev) {
    var el = ev.target;
    var a = el && el.closest ? el.closest('a') : null;
    if (!a) return;
    applyUtm();   // picks up links added after load, before the browser follows them
    var e = eventFor(a);
    if (!e) return;
    e.event = true;
    e.no_session = true;   // count every click, not only the first in a session
    track(e);
  }

  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);   // middle-click / new tab
})();
