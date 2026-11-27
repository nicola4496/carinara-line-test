// LINEの受付URLをここに設定します。未設定の場合は空文字のままにします。
const LINE_URL = "https://lin.ee/QbGbA3D";

const LINE_ROUTES = new Map([
  ["r8k4n2", "https://s.lmes.jp/landing-qr/2012129648-9G4kR6GL?uLand=jBn2xF"], // Meta広告
  ["w3m7p9", "https://s.lmes.jp/landing-qr/2012129648-9G4kR6GL?uLand=2M2VFA"], // TikTok_1
  ["h6v2c8", "https://s.lmes.jp/landing-qr/2012129648-9G4kR6GL?uLand=gan6yX"], // TikTok_2
  ["b9q5s3", "https://s.lmes.jp/landing-qr/2012129648-9G4kR6GL?uLand=TsPxD4"], // TikTok_3
]);
const params = new URLSearchParams(window.location.search);
const from = params.get("from");
const ref = params.get("ref");
const routeUrl = /^[A-Za-z0-9_-]{6,64}$/.test(from || "") &&
  /^[A-Za-z0-9]{4,64}$/.test(ref || "") ?
  `https://s.lmes.jp/landing-qr/2012129648-9G4kR6GL?uLand=${ref}` : "";
const hasAdMarker = ["gclid", "dclid", "gbraid", "wbraid", "gad_source", "gad_campaignid"]
  .some((key) => params.has(key)) ||
  /^(cpc|ppc|.*paid.*|cpm|cpv|cpa|display|sem)$/i.test(params.get("utm_medium") || "");
let isGoogleSearch = false;
try {
  const referrer = new URL(document.referrer);
  isGoogleSearch = referrer.protocol === "https:" &&
    /^(www\.)?google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(referrer.hostname) &&
    (referrer.pathname === "/" || referrer.pathname === "/search");
} catch {
  // 参照元が不明な場合は通常リンクを使います。
}
const organicUrl = "https://s.lmes.jp/landing-qr/2012129648-9G4kR6GL?uLand=ArFSeH";
const lineUrl = (routeUrl || (params.has("from") ? LINE_ROUTES.get(from) || LINE_URL :
  isGoogleSearch && !hasAdMarker ? organicUrl : LINE_URL)).trim();

document.querySelectorAll("[data-line]").forEach((button) => {
  button.href = lineUrl || "#";

  button.addEventListener("click", (event) => {
    if (!lineUrl) {
      event.preventDefault();
      window.alert("受付準備中です");
      return;
    }

    // 計測が利用できない場合も、リンクの通常の遷移を維持します。
    try {
      if (typeof window.fbq === "function") {
        window.fbq("trackCustom", "LineButtonClick");
      }
    } catch {
      // 計測エラーでLINEへの遷移を妨げないようにします。
    }
  });
});

const animatedLineButtons = document.querySelectorAll(".main-lp .line-cta");
if (animatedLineButtons.length && "IntersectionObserver" in window) {
  const pulseClass = "line-cta-pulsing";
  const observer = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= 0.5) {
        target.classList.add(pulseClass);
      } else if (target.classList.contains(pulseClass)) {
        target.classList.remove(pulseClass);
        observer.unobserve(target);
      }
    }
  }, { threshold: 0.5 });

  animatedLineButtons.forEach((button) => {
    observer.observe(button);
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      observer.unobserve(button);
      button.classList.remove(pulseClass);
      button.classList.add("line-cta-pressed");
    });
    for (const event of ["pointerup", "pointercancel", "pointerleave"]) {
      button.addEventListener(event, () => button.classList.remove("line-cta-pressed"));
    }
  });
}
