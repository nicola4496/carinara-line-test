(() => {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return;

  const marker = "_carinara_line_handoff";
  const page = new URL(location.href);
  const source = page.searchParams.get("utm_source") || "";
  const from = page.searchParams.get("from") || "";
  let tikTokReferrer = false;
  try {
    const hostname = new URL(document.referrer).hostname;
    tikTokReferrer = hostname === "tiktok.com" || hostname.endsWith(".tiktok.com");
  } catch {
    // The WebView can omit its referrer.
  }

  const tikTokRoutes = [
    "w3m7p9", "h6v2c8", "b9q5s3", "r67f9e301cc", "r61b307f015",
    "r6e944b2a14", "r091cb55cec", "r44e5b01fe5", "r6030460aa8", "rf6664eec78", "r1a322df06b",
  ];
  const tiktok = /\b(?:TikTok|trill|musical[_.]ly|aweme)\b/i.test(ua) ||
    (/BytedanceWebview/i.test(ua) &&
      (tikTokReferrer || /^tiktok$/i.test(source) || tikTokRoutes.includes(from)));
  const track = (event, details = {}) => {
    try {
      if (typeof window.fbq === "function") window.fbq("trackCustom", event, details);
    } catch {
      // Analytics must not block the registration flow.
    }
  };

  const token = page.searchParams.get(marker) || "";
  const externalBrowser = /(?:Version\/[\d.]+.*Safari\/|CriOS\/|FxiOS\/|EdgiOS\/)/i.test(ua) &&
    !/BytedanceWebview|Instagram|FBAN|FBAV|MicroMessenger|\bLine\//i.test(ua);
  if (!tiktok) {
    if (externalBrowser && /^[a-f0-9]{32}$/.test(token)) {
      // Preserve unrelated parameters, including their original encoding and order.
      page.search = page.search.slice(1).split("&").filter((part) => !part.startsWith(marker + "=")).join("&");
      try {
        history.replaceState(history.state, "", page.href);
        try {
          const key = marker + ":" + token;
          if (sessionStorage.getItem(key)) return;
          sessionStorage.setItem(key, "1");
        } catch {
          // Removing the marker still prevents duplicate events on reload.
        }
        track("TikTokLineExternalReturn");
      } catch {
        // Keep the existing page and CTA available.
      }
    }
    return;
  }

  const dialog = document.getElementById("line-handoff");
  if (typeof dialog?.showModal !== "function") return;
  const copy = document.getElementById("line-handoff-copy");
  const manual = document.getElementById("line-handoff-manual");
  const url = document.getElementById("line-handoff-url");
  const status = document.getElementById("line-handoff-status");
  let copyRecorded = false;
  let copyPending = false;
  const instructions = "Safariを開き、アドレス欄に貼り付けて移動し、LINEボタンをタップしてください。";

  document.querySelectorAll(".main-lp .line-cta[data-line]").forEach((button) => {
    button.addEventListener("click", (event) => {
      if (event.defaultPrevented || dialog.open) return;
      dialog.showModal();
      event.preventDefault();
      if (!/^[a-f0-9]{32}$/.test(page.searchParams.get(marker) || "")) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        const handoff = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        page.search += (page.search ? "&" : "?") + marker + "=" + handoff;
        try { history.replaceState(history.state, "", page.href); } catch { /* Copy still works. */ }
      }
      url.value = page.href;
      track("TikTokLineGuideView");
    });
  });

  function copied(method) {
    if (!copyRecorded) track("TikTokLineUrlCopy", { method });
    copyRecorded = true;
    status.textContent = "URLをコピーしました。" + instructions;
  }

  copy.addEventListener("click", async () => {
    if (copyPending) return;
    copyPending = true;
    copyRecorded = false;
    try {
      await navigator.clipboard.writeText(url.value);
      copied("clipboard");
    } catch {
      manual.hidden = false;
      url.focus();
      url.select();
      status.textContent = instructions;
    } finally {
      copyPending = false;
    }
  });
  url.addEventListener("copy", () => copied("manual"));
})();
