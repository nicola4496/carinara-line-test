"use strict";

const byId = (id) => document.getElementById(id);
const userAgent = navigator.userAgent;
const android = /Android/i.test(userAgent);
const ios = /iPhone|iPad|iPod/i.test(userAgent) ||
  (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1);
const tiktok = /TikTok|BytedanceWebview|musical_ly|aweme/i.test(userAgent);
const os = android ? "Android" : ios ? "iOS / iPadOS" : "その他";
const browser = android && (/; wv\)/i.test(userAgent) || /Version\/4\.0.*Chrome/i.test(userAgent))
  ? "Android WebViewの可能性"
  : ios && tiktok ? "iOSアプリ内WebViewの可能性"
  : /CriOS|Chrome/i.test(userAgent) ? "Chrome系（UA推定）"
  : /Version\/.*Safari/i.test(userAgent) ? "Safari系（UA推定）" : "判定不能";
const tiktokResult = tiktok ? "TikTok系の識別子あり（推定）" : "識別子なし（判定不能）";
byId("ua").textContent = userAgent;
byId("os").textContent = os;
byId("browser").textContent = browser;
byId("tiktok").textContent = tiktokResult;

const liffId = "2012129648-9G4kR6GL";
const elmeBase = `https://s.lmes.jp/landing-qr/${liffId}`;
const liff = `https://liff.line.me/${liffId}`;
const outcomes = {
  opened: "LINEアプリ起動", login: "LINEログイン画面", consent: "認証・同意画面",
  addScreen: "友だち追加画面", inflow: "エルメの流入経路記録",
  tag: "エルメのタグ付与", action: "エルメの自動アクション",
};
const methods = {
  A: "エルメ発行URLへ直接", B: "現行LIFF（経路なし）", C: "現行LIFF（経路あり）",
  D: "旧LIFF HTTPS（検証用）", E: "旧 line://app（検証用）",
  F: "Android IntentでLINEを起動（検証用）",
  G: "LINE公式アカウントの直接追加",
  H: "LINE公式の経路別友だち追加",
};
const manualMethods = {
  B0: "pure-b", I: "pure-chat", J: "pure-friends", K: "pure-account", L: "pure-short",
  M: "pure-chrome", N: null,
};
const storageKey = "carinara-line-test-v2";
let state = { attempts: [], observations: [], config: {} };
try {
  state = JSON.parse(localStorage.getItem(storageKey)) || state;
} catch {}
const latest = () => state.attempts.at(-1);
const elmeInput = byId("elme-input");
const officialInput = byId("official-input");
const production = byId("production");
elmeInput.value = state.config.elme || "";
officialInput.value = state.config.official || "";

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { byId("log-status").textContent = "端末に保存できません。離れる前にJSONを保存してください。"; }
}

function parse(value) {
  try { return new URL(value); } catch { return null; }
}

function updateLinks() {
  const elme = parse(elmeInput.value.trim());
  const ref = elme?.searchParams.get("uLand");
  const validElme = elme && elme.origin + elme.pathname === elmeBase &&
    !elme.username && !elme.password && /^[A-Za-z0-9]{4,64}$/.test(ref || "");
  const reference = validElme ? ref : production.checked && !elmeInput.value.trim() ? "2M2VFA" : "";
  const suffix = reference ? `?uLand=${encodeURIComponent(reference)}` : "";
  const official = parse(officialInput.value.trim());
  const allowedOfficial = official?.protocol === "https:" && !official.username && !official.password &&
    ((official.host === "lin.ee" && /^\/[A-Za-z0-9]+$/.test(official.pathname)) ||
      (official.host === "line.me" && /^\/R\/ti\/p\/.+/.test(official.pathname)));
  const urls = {
    A: validElme ? elme.href : reference ? elmeBase + suffix : "",
    B: liff,
    C: reference ? liff + suffix : "",
    D: `https://line.me/R/app/${liffId}${suffix}`,
    E: `line://app/${liffId}${suffix}`,
    F: android ? `intent://app/${liffId}${suffix}#Intent;scheme=line;package=jp.naver.line.android;end` : "",
    G: "https://line.me/R/ti/p/@729poyjb",
    H: allowedOfficial ? official.href : "",
  };
  for (const [id, url] of Object.entries(urls)) {
    const link = byId(`method-${id}`);
    if (url) link.href = url;
    else link.removeAttribute("href");
    link.setAttribute("aria-disabled", String(!url));
  }
  byId("route").textContent = urls.A || "未設定";
  byId("config-status").textContent = [
    elmeInput.value && !validElme ? "エルメ発行URLを確認してください。" : "",
    officialInput.value && !allowedOfficial ? "LINE公式で発行した https://lin.ee/ または https://line.me/R/ti/p/ のURLを入力してください。" : "",
    !urls.A ? "A・Cは検証用エルメURLの入力後に有効になります。" : "",
    !urls.H ? "HはLINE公式の経路別URLの入力後に有効になります。" : "",
  ].filter(Boolean).join(" ");
  state.config = { elme: elmeInput.value, official: officialInput.value };
  save();
}

let lastTap = -Infinity;
for (const [id, name] of Object.entries(methods)) {
  const link = document.createElement("a");
  link.className = "test";
  link.id = `method-${id}`;
  link.textContent = `${id}. ${name}`;
  link.addEventListener("click", (event) => {
    if (!link.hasAttribute("href") || performance.now() - lastTap < 850) {
      event.preventDefault();
      return;
    }
    lastTap = performance.now();
    // Leave navigation to the anchor in this same tap.
    startAttempt(id, name, link.getAttribute("href"), "HTML aタグ（クリック記録あり）", false);
    requestAnimationFrame(render);
  });
  byId("links").append(link);
}
function startAttempt(method, name, url, navigation, update = true) {
  state.attempts.push({
    method, name, url, navigation, time: new Date().toISOString(),
    results: Object.fromEntries(Object.keys(outcomes).map((key) => [key, "unknown"])),
    taps: null, note: "",
  });
  record(update ? "手動で試行登録" : "遷移試行", method, update);
}

const manualSelect = byId("manual-method");
for (const [method, id] of Object.entries(manualMethods)) {
  const name = id ? byId(id).textContent.trim() : "N. TikTokのメニューから外部ブラウザ";
  manualSelect.add(new Option(name, method));
}
byId("manual-start").addEventListener("click", () => {
  const method = manualSelect.value;
  const id = manualMethods[method];
  startAttempt(method, manualSelect.selectedOptions[0].text, id ? byId(id).href : location.href,
    id ? "HTML aタグ（タップ処理なし）" : "TikTokメニューまたはURLを手動で開く");
});

for (const input of [elmeInput, officialInput, production]) input.addEventListener("input", updateLinks);
updateLinks();

for (const [key, name] of Object.entries(outcomes)) {
  const label = document.createElement("label");
  label.textContent = name;
  const select = document.createElement("select");
  select.id = key;
  for (const [value, text] of [["unknown", "未確認"], ["yes", "あり"], ["no", "なし"]]) {
    select.add(new Option(text, value));
  }
  select.addEventListener("change", () => {
    latest().results[key] = select.value;
    save();
    render();
  });
  label.append(select);
  byId("outcomes").append(label);
}
byId("taps").addEventListener("change", ({ target }) => {
  if (!latest()) return;
  latest().taps = target.validity.valid && target.value ? target.valueAsNumber : null;
  save();
  render();
});
byId("note").addEventListener("change", ({ target }) => {
  if (!latest()) return;
  latest().note = target.value;
  save();
  render();
});

function json() {
  return JSON.stringify({ userAgent, os, browser, tiktok: tiktokResult,
    attempts: state.attempts, events: state.observations }, null, 2);
}
function render() {
  const attempt = latest();
  byId("attempt").textContent = attempt ? `${attempt.method}. ${attempt.name} / ${attempt.navigation || "HTML aタグ"} / ${attempt.time}` : "遷移試行前";
  byId("checks").disabled = !attempt;
  for (const key of Object.keys(outcomes)) byId(key).value = attempt?.results[key] || "unknown";
  byId("taps").value = attempt?.taps ?? "";
  byId("note").value = attempt?.note || "";
  byId("log").textContent = json();
}
function record(event, detail, update = true) {
  state.observations.push({ time: new Date().toISOString(), attempt: latest()?.time ?? null, event, detail });
  state.observations = state.observations.slice(-200);
  save();
  if (update) render();
}
byId("copy-log").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(json());
    byId("log-status").textContent = "JSONをコピーしました。";
  } catch {
    byId("log-status").textContent = "コピーできませんでした。JSONをダウンロードするか、下の結果を選択してください。";
  }
});
byId("download").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([json()], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "line-test-results.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});
document.addEventListener("visibilitychange", () => record("visibilitychange", document.visibilityState, !document.hidden));
window.addEventListener("pagehide", (event) => record("pagehide", `persisted=${event.persisted}`, false));
window.addEventListener("pageshow", (event) => record("pageshow", `persisted=${event.persisted}`));
window.addEventListener("error", (event) => record("JavaScriptエラー", event.message));
window.addEventListener("unhandledrejection", () => record("未処理の非同期エラー", ""));
record("ページ初期化", document.visibilityState);
