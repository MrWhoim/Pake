// Pake --inject script: approximates the four ad-blocking toggles from the Pake desktop app.
// Cosmetic hiding + request/element blocking by hostname. Not a full uBlock replacement.
(function () {
  if (window.__pakeAdblock) return;
  window.__pakeAdblock = true;

  const ADS = [
    "doubleclick.net",
    "googlesyndication.com",
    "googleadservices.com",
    "adservice.google.",
    "adsterra.com",
    "exoclick.com",
    "juicyads.com",
    "propellerads.com",
    "popads.net",
    "popcash.net",
    "taboola.com",
    "outbrain.com",
    "adnxs.com",
    "criteo.com",
    "hilltopads.",
    "trafficjunky.",
    "clickadu.com",
    "adcash.com",
  ];
  const TRACKERS = [
    "google-analytics.com",
    "googletagmanager.com",
    "facebook.net/en_US/fbevents",
    "connect.facebook.net",
    "hotjar.com",
    "clarity.ms",
    "scorecardresearch.com",
    "mc.yandex.ru",
    "histats.com",
    "segment.io",
    "mixpanel.com",
    "amplitude.com",
    "sentry.io/api",
  ];
  const CHINESE = [
    "pos.baidu.com",
    "hm.baidu.com",
    "cnzz.com",
    "umeng.com",
    "tanx.com",
    "alimama.com",
    "gdt.qq.com",
    "pangolin-sdk-toutiao.com",
    "csjplatform.com",
  ];
  const BLOCK = ADS.concat(TRACKERS, CHINESE);
  const bad = (u) => {
    try {
      u = String(u);
    } catch (e) {
      return false;
    }
    return BLOCK.some((h) => u.indexOf(h) !== -1);
  };

  // 1) Network: block fetch / XHR / beacon to known ad + tracker hosts
  const _fetch = window.fetch;
  if (_fetch)
    window.fetch = function (r) {
      const u = r && r.url ? r.url : r;
      return bad(u)
        ? Promise.reject(new TypeError("blocked"))
        : _fetch.apply(this, arguments);
    };
  const _open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    if (bad(u)) {
      this.send = function () {};
    }
    return _open.apply(this, arguments);
  };
  if (navigator.sendBeacon) {
    const _b = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (u, d) => (bad(u) ? true : _b(u, d));
  }

  // 2) Elements: strip script/iframe/img/link tags pointing at blocked hosts
  const sweep = (root) => {
    (root.querySelectorAll
      ? root.querySelectorAll("script[src],iframe[src],img[src],link[href]")
      : []
    ).forEach((el) => {
      if (bad(el.src || el.href)) el.remove();
    });
  };
  new MutationObserver((ms) =>
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        if ((n.src || n.href) && bad(n.src || n.href)) n.remove();
        else sweep(n);
      }),
    ),
  ).observe(document.documentElement, { childList: true, subtree: true });

  // 3) Cosmetic: hide ad slots, cookie banners, Chinese ad slots
  const css = `
    ins.adsbygoogle, iframe[src*="doubleclick"], iframe[src*="googlesyndication"],
    [id^="google_ads"], [id^="div-gpt-ad"], [class~="ad"], [class~="ads"], [class~="advert"],
    [class~="ad-banner"], [class~="ad-container"], [class~="ad-slot"], [class~="banner-ad"],
    [id="ads"], [id="ad-banner"], a[href*="adsterra"], a[href*="exoclick"], a[href*="juicyads"],
    iframe[src*="adsterra"], iframe[src*="exoclick"],
    /* cookie notices */
    #onetrust-banner-sdk, #onetrust-consent-sdk, #CybotCookiebotDialog, .cc-window, .cc-banner,
    [id*="cookie-banner"], [id*="cookie-consent"], [class*="cookie-banner"], [class*="cookie-consent"],
    [class*="gdpr"], [id*="gdpr"], [class*="consent-banner"],
    /* Chinese-site ads */
    [id^="BAIDU_"], [id^="cpro_"], iframe[src*="baidu.com"], [class*="bdsharebuttonbox-ad"], [class*="gdt-"]
    { display: none !important; visibility: hidden !important; }
    body { overflow: auto !important; }`;
  const addStyle = () => {
    const s = document.createElement("style");
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  };
  addStyle();
  document.addEventListener("DOMContentLoaded", () => sweep(document));

  // 4) Popups: block window.open from scripts without a user click
  const _wo = window.open;
  let lastClick = 0;
  addEventListener(
    "click",
    () => {
      lastClick = Date.now();
    },
    true,
  );
  window.open = function () {
    return Date.now() - lastClick < 800 ? _wo.apply(this, arguments) : null;
  };
})();
