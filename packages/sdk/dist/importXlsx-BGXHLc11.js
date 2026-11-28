var y = Object.defineProperty;
var g = (e, s, t) => s in e ? y(e, s, { enumerable: !0, configurable: !0, writable: !0, value: t }) : e[s] = t;
var A = (e, s, t) => g(e, typeof s != "symbol" ? s + "" : s, t);
import { httpsCallable as _ } from "firebase/functions";
const x = "ltps-accounts", k = "@tmail.ilc.edu.tw", $ = ["tmail.ilc.edu.tw", "gmail.com"], E = [
  "校長室",
  "教務處",
  "學務處",
  "總務處",
  "人事室",
  "會計室",
  "輔導室",
  "幼兒園",
  "其他"
], f = {
  finance: {
    id: "finance",
    name: "利澤國小基金預算管理系統",
    shortName: "財務預算",
    description: "年度校務基本資料、歲入歲出、預算書表與議會報表填報系統",
    url: "https://ltps-finance-budget.web.app",
    accountViewerModules: ["settings"],
    roles: [
      { key: "admin", label: "管理者", shortCode: "a", isAdmin: !0, supportsModules: !1 },
      { key: "editor", label: "填報人員", shortCode: "e", isAdmin: !1, supportsModules: !0 }
    ],
    modules: [
      { key: "basic", shortCode: "bs", label: "基本資料", desc: "班級數、學生人數、教師人力等學校基本統計資料" },
      { key: "specialNeeds", shortCode: "sn", label: "特生統計", desc: "原住民、新住民、低收入戶、身障生、單親生等統計人數" },
      { key: "budget", shortCode: "bg", label: "歲入歲出", desc: "年度歲入歲出預算與決算金額、差異原因說明" },
      { key: "library", shortCode: "lb", label: "圖書藏書", desc: "圖書館藏書量統計" },
      { key: "language", shortCode: "lg", label: "族語開班", desc: "本土語言（閩南語、客語）及原住民族語開班班級數與學生人數" },
      { key: "languageCert", shortCode: "lc", label: "族語認證", desc: "師資與學生族語能力認證統計、通過名冊登錄" },
      { key: "awards", shortCode: "aw", label: "獲獎紀錄", desc: "記錄學生與學校各項競賽獲獎資訊" },
      { key: "club", shortCode: "cl", label: "課後社團", desc: "課後社團開設班別與人數" },
      { key: "careSupport", shortCode: "cs", label: "課照學扶", desc: "課後照顧、學習扶助等開班情況與人數" },
      { key: "land", shortCode: "ld", label: "校地概況", desc: "校地總面積（公頃）與各地號公告現值資訊" },
      { key: "building", shortCode: "bd", label: "校舍概況", desc: "校舍建築物樓層、樓地板面積、興建年度與耐震能力現況" },
      { key: "inquiry", shortCode: "iq", label: "質詢答詢", desc: "議員質詢與學校答詢內容存檔" },
      { key: "budgetbook", shortCode: "bb", label: "預算書表", desc: "基金來源與用途明細表，含預算書 PDF 上傳" },
      { key: "report", shortCode: "rp", label: "報表匯出", desc: "產出並匯出議會報表（PDF／Excel）" },
      { key: "archive", shortCode: "ar", label: "歷史歸檔", desc: "查閱歷年資料歸檔" },
      { key: "settings", shortCode: "st", label: "帳號管理", desc: "檢視系統帳號與權限（異動需具管理者身分）" }
    ]
  },
  board: {
    id: "board",
    name: "校長儀表板",
    shortName: "校長儀表板",
    description: "校務即時彙整統計儀表板（/board）",
    url: "https://ltps-finance-budget.web.app/board",
    accountViewerModules: [],
    roles: [
      { key: "admin", label: "管理者", shortCode: "a", isAdmin: !0, supportsModules: !1 },
      { key: "viewer", label: "檢視人員", shortCode: "v", isAdmin: !1, supportsModules: !1 }
    ],
    modules: []
  },
  patrol: {
    id: "patrol",
    name: "校園巡堂助手",
    shortName: "校園巡堂",
    description: "課表管理、日常巡堂紀錄、缺曠與校園事件通報",
    url: "",
    accountViewerModules: [],
    roles: [
      { key: "admin", label: "系統管理員", shortCode: "a", isAdmin: !0, supportsModules: !1 },
      { key: "user", label: "巡堂人員", shortCode: "u", isAdmin: !1, supportsModules: !1 }
    ],
    modules: []
  }
}, S = {
  a: "admin",
  e: "editor",
  u: "user",
  v: "viewer"
};
function M(e, s) {
  if (!e) return null;
  const t = s == null ? void 0 : s.roles.find((r) => r.shortCode === e || r.key === e);
  return t ? t.key : S[e] || e;
}
function D(e, s) {
  if (!Array.isArray(e) || e.length === 0) return [];
  const t = /* @__PURE__ */ new Map();
  return ((s == null ? void 0 : s.modules) || []).forEach((r) => {
    t.set(r.shortCode, r.key), t.set(r.key, r.key);
  }), [...new Set(e.map((r) => t.get(r) || r))];
}
function w(e, s) {
  if (!e) return !1;
  const t = s == null ? void 0 : s.roles.find((r) => r.key === e);
  return t ? !!t.isAdmin : e === "admin";
}
const m = {
  allowed: !1,
  isSuperAdmin: !1,
  isAppAdmin: !1,
  role: null,
  modules: []
};
function q({
  profileState: e,
  account: s,
  appId: t,
  appConfig: r
}) {
  var a;
  if (e === "signed-out")
    return { ...m, code: "not-signed-in", reason: "請先登入後再操作。" };
  if (e === "loading")
    return { ...m, code: "profile-loading", reason: "正在確認帳號權限，請稍候。" };
  if (e === "missing" || !s)
    return { ...m, code: "profile-missing", reason: "找不到此帳號的權限資料，請聯絡系統管理員。" };
  if (e === "error")
    return { ...m, code: "profile-error", reason: "無法確認帳號權限，請稍後再試或聯絡系統管理員。" };
  if (s.globalStatus !== "active")
    return {
      ...m,
      code: "global-disabled",
      reason: "此帳號已全校停用，請聯絡系統管理員。"
    };
  const o = !!s.isSuperAdmin;
  if (!t)
    return {
      allowed: !0,
      code: "access-granted",
      reason: null,
      isSuperAdmin: o,
      isAppAdmin: o,
      role: o ? "super-admin" : null,
      modules: []
    };
  const l = r || f[t] || null, n = (a = s.apps) == null ? void 0 : a[t];
  return o ? {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !0,
    isAppAdmin: !0,
    role: (n == null ? void 0 : n.role) || "admin",
    modules: []
  } : n ? n.status !== "active" ? {
    ...m,
    code: "app-disabled",
    reason: `此帳號在「${(l == null ? void 0 : l.name) || t}」的權限已停用，請聯絡系統管理員。`
  } : {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !1,
    isAppAdmin: w(n.role, l),
    role: n.role,
    modules: Array.isArray(n.modules) ? [...n.modules] : []
  } : {
    ...m,
    code: "app-denied",
    reason: `此帳號尚未開通「${(l == null ? void 0 : l.name) || t}」使用權限，請聯絡系統管理員。`
  };
}
function j(e, s, t) {
  var u;
  if (!e || e.g !== 1)
    return {
      ...m,
      code: e ? "global-disabled" : "profile-missing",
      reason: e ? "此帳號已全校停用，請聯絡系統管理員。" : "找不到此帳號的權限資料，請聯絡系統管理員。"
    };
  const r = t || f[s] || null, o = e.sa === 1, l = (u = e.apps) == null ? void 0 : u[s], n = M(l == null ? void 0 : l.r, r);
  return o ? {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !0,
    isAppAdmin: !0,
    role: n || "admin",
    modules: []
  } : !l || !n ? {
    ...m,
    code: "app-denied",
    reason: `此帳號尚未開通「${(r == null ? void 0 : r.name) || s}」使用權限，請聯絡系統管理員。`
  } : {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !1,
    isAppAdmin: w(n, r),
    role: n,
    modules: D(l.m, r)
  };
}
function F(e, s) {
  return e != null && e.allowed ? e.isSuperAdmin || e.isAppAdmin || e.modules.includes(s) : !1;
}
class L extends Error {
  constructor({ credential: t, email: r }) {
    super("這個 Google 帳號已對應現有的密碼帳號，請輸入原密碼以完成連結");
    A(this, "code", "auth/account-exists-with-different-credential");
    A(this, "credential");
    A(this, "email");
    this.name = "GoogleLinkRequiredError", this.credential = t, this.email = r;
  }
}
const T = {
  error: null,
  pendingCredential: null,
  pendingEmail: null
};
function P(e, s) {
  switch (s.type) {
    case "set-error":
      return { ...e, error: s.error };
    case "link-required":
      return {
        error: null,
        pendingCredential: s.credential,
        pendingEmail: s.email
      };
    case "google-login-succeeded":
    case "password-login-succeeded":
    case "cancel-link":
    case "logout":
      return T;
    default:
      return e;
  }
}
function v(e, { stage: s } = {}) {
  return e ? e === "auth/popup-closed-by-user" || e === "auth/cancelled-popup-request" ? null : e === "auth/popup-blocked" ? "瀏覽器阻擋了 Google 登入視窗，請允許彈出視窗後再試" : e === "auth/credential-already-use" || e === "auth/credential-already-in-use" ? "此 Google 帳號已連結至其他使用者，請聯絡系統管理員" : e === "auth/user-disabled" ? "此帳號已停用，請聯絡系統管理員" : e === "auth/invalid-credential" || e === "auth/wrong-password" || e === "auth/user-not-found" ? s === "link" ? "原密碼不正確，請重新輸入以完成連結" : "帳號或密碼不正確" : e === "auth/too-many-requests" ? "嘗試次數過多，請稍後再試" : e === "auth/network-request-failed" ? "網路連線異常，請確認網路狀態後再試" : e === "auth/blocking-function-error-response" || e === "auth/internal-error" ? "此帳號尚未建立或已停用，請聯絡系統管理員。" : `登入失敗（${e}）` : "登入失敗，請稍後再試";
}
async function B({
  auth: e,
  provider: s,
  signInWithPopup: t,
  credentialFromError: r
}) {
  var o;
  try {
    return await t(e, s);
  } catch (l) {
    const n = l;
    if ((n == null ? void 0 : n.code) === "auth/popup-closed-by-user" || (n == null ? void 0 : n.code) === "auth/cancelled-popup-request")
      return null;
    if ((n == null ? void 0 : n.code) === "auth/account-exists-with-different-credential") {
      const u = r(l), a = ((o = n.customData) == null ? void 0 : o.email) || "";
      if (u && a)
        throw new L({ credential: u, email: a });
    }
    throw l;
  }
}
async function C({
  auth: e,
  email: s,
  password: t,
  pendingCredential: r,
  signInWithEmailAndPassword: o,
  linkWithCredential: l,
  signOut: n
}) {
  let u;
  try {
    u = await o(e, s, t);
  } catch (a) {
    const d = a;
    throw d.stage = "sign-in", a;
  }
  if (r)
    try {
      await l(u.user, r);
    } catch (a) {
      await n(e).catch(() => {
      });
      const d = a;
      throw d.stage = "link", a;
    }
  return u;
}
function I(e) {
  const s = (t) => {
    const r = _(e, t);
    return async (o) => (await r(o)).data;
  };
  return {
    getMyAccess: (t = null) => s("accounts_getMyAccess")({ appId: t }),
    listAppAccounts: (t) => s("accounts_list")({ mode: "app", appId: t }),
    listHubAccounts: () => s("accounts_list")({ mode: "hub" }),
    createAccount: s("accounts_create"),
    updateAccount: s("accounts_update"),
    setAppStatus: s("accounts_setAppStatus"),
    setGlobalStatus: s("accounts_setGlobalStatus"),
    setSuperAdmin: s("accounts_setSuperAdmin"),
    importAccounts: s("accounts_import"),
    listApps: () => s("accounts_listApps")({}),
    upsertApp: s("accounts_upsertApp"),
    listLogs: (t = {}) => s("accounts_listLogs")(t)
  };
}
const H = ["姓名", "帳號", "處室", "職稱", "權限", "負責模組"], N = {
  姓名: "name",
  帳號: "account",
  Email: "account",
  email: "account",
  處室: "dept",
  職稱: "jobTitle",
  權限: "role",
  角色: "role",
  負責模組: "modules"
};
function b(e) {
  return e == null ? "" : String(e).trim();
}
function R(e, s) {
  const t = s.utils.book_new(), r = (e.modules || []).length > 0, o = e.roles.find((i) => i.isAdmin) || e.roles[0], l = e.roles.find((i) => !i.isAdmin) || e.roles[0], n = r ? ["姓名", "帳號", "處室", "職稱", "權限", "負責模組"] : ["姓名", "帳號", "處室", "職稱", "權限"], u = r ? e.modules.slice(0, 2).map((i) => i.label).join("、") : "", a = [
    n,
    r ? ["王小明", "wang.xm", "總務處", "出納組長", (l == null ? void 0 : l.label) || "", u] : ["王小明", "wang.xm", "教務處", "教學組長", (l == null ? void 0 : l.label) || ""],
    r ? ["陳小華", "chen.xh", "教務處", "教務主任", (o == null ? void 0 : o.label) || "", ""] : ["陳小華", "chen.xh", "教務處", "教務主任", (o == null ? void 0 : o.label) || ""]
  ], d = s.utils.aoa_to_sheet(a);
  d["!cols"] = r ? [{ wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 30 }] : [{ wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 12 }], s.utils.book_append_sheet(t, d, "帳號匯入範本");
  const c = e.roles.map((i) => `「${i.label}」`).join("、"), h = [
    ["欄位", "說明"],
    ["系統", `${e.name}（${e.id}）`],
    ["姓名", "必填。"],
    ["帳號", `必填。只輸入 @ 之前的部分會自動補上「${k}」；若為其他網域請輸入完整 Email。若此 Email 已在全校帳號名單中，會直接為其開通本系統權限。`],
    ["處室", `必填，請填入以下其中一項：${E.join("、")}。`],
    ["職稱", "選填（例如：教務主任、教學組長）。"],
    ["權限", `必填，請填入：${c}。`]
  ];
  r && (h.push(["負責模組", "僅非管理者角色需要填寫；管理者可存取全部模組，留空即可。多個模組請用頓號（、）或逗號分隔。"]), h.push(["可填入的模組名稱", e.modules.map((i) => i.label).join("、")]));
  const p = s.utils.aoa_to_sheet(h);
  return p["!cols"] = [{ wch: 18 }, { wch: 76 }], s.utils.book_append_sheet(t, p, "填寫說明"), t;
}
function V(e, s) {
  var a, d;
  const t = (a = e == null ? void 0 : e.SheetNames) == null ? void 0 : a[0], r = t && ((d = e == null ? void 0 : e.Sheets) == null ? void 0 : d[t]);
  if (!r) return { rows: [], error: "找不到工作表內容，請確認檔案格式正確。" };
  const o = s.utils.sheet_to_json(r, { header: 1, defval: "" });
  if (o.length === 0) return { rows: [], error: "檔案是空的，請至少填寫一筆帳號資料。" };
  const n = o[0].map((c) => b(c)).map((c) => N[c] || null);
  if (!n.includes("name") || !n.includes("account"))
    return {
      rows: [],
      error: "找不到「姓名」或「帳號」欄位標題，請使用「下載範例檔」提供的範本格式。"
    };
  const u = o.slice(1).map((c) => {
    const h = {
      name: "",
      account: "",
      dept: "",
      jobTitle: "",
      role: "",
      modules: ""
    };
    return n.forEach((p, i) => {
      p && (h[p] = b(c[i]));
    }), h;
  }).filter((c) => c.name || c.account);
  return u.length === 0 ? { rows: [], error: "找不到任何帳號資料列，請確認範本中至少有一筆資料。" } : { rows: u, error: null };
}
export {
  x as A,
  f as D,
  $ as E,
  L as G,
  E as V,
  H as a,
  k as b,
  R as c,
  C as d,
  I as e,
  D as f,
  M as g,
  q as h,
  j as i,
  F as j,
  T as k,
  v as m,
  V as p,
  P as r,
  B as s
};
