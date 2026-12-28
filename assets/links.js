/* ---------------------------------------------------------------------------
   SoloFinanceOS Resource Hub — affiliate link slots
   ---------------------------------------------------------------------------
   This is the ONLY file to edit when a PartnerStack affiliate link is approved.

   Before approval each slot is "" so the link keeps the official, non-affiliate
   URL that is already in index.html (href="https://...").

   After PartnerStack approves a program, paste its tracking URL (https://…)
   into the matching slot below and commit. The script swaps every anchor that
   carries data-affiliate="<key>" to the tracking URL. No HTML edits needed.

   Keys:  freshbooks  |  kit  |  zapier
   --------------------------------------------------------------------------- */
window.SOLO_AFFILIATE_LINKS = {
  freshbooks: "", // PartnerStack → FreshBooks affiliate tracking URL
  kit: "",        // PartnerStack → Kit affiliate tracking URL
  zapier: ""      // PartnerStack → Zapier affiliate tracking URL
};

/* ---------------------------------------------------------------------------
   Cookie-free, privacy-friendly analytics slot (GoatCounter, free tier)
   ---------------------------------------------------------------------------
   Paste the GoatCounter count endpoint for this site when the account exists:
     https://<code>.goatcounter.com/count
   Leave "" to keep analytics completely off — assets/analytics.js then makes
   no network request at all. This is a public URL, not a secret.
   --------------------------------------------------------------------------- */
window.SOLO_ANALYTICS = {
  goatcounter: "https://solofinanceos.goatcounter.com/count"
};

(function () {
  var links = window.SOLO_AFFILIATE_LINKS || {};
  var nodes = document.querySelectorAll("a[data-affiliate]");
  for (var i = 0; i < nodes.length; i++) {
    var key = nodes[i].getAttribute("data-affiliate");
    var url = links[key];
    if (typeof url === "string" && /^https:\/\//.test(url)) {
      nodes[i].setAttribute("href", url);
      nodes[i].setAttribute("data-affiliate-status", "active");
    }
  }
})();
