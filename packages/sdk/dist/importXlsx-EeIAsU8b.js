var y = Object.defineProperty;
var g = (e, t, s) => t in e ? y(e, t, { enumerable: !0, configurable: !0, writable: !0, value: s }) : e[t] = s;
var A = (e, t, s) => g(e, typeof t != "symbol" ? t + "" : t, s);
import { httpsCallable as _ } from "firebase/functions";
const O = "ltps-account-hub", v = "(default)", x = "https://ltps-account-hub.mihsia.workers.dev", k = "@tmail.ilc.edu.tw", G = ["tmail.ilc.edu.tw", "gmail.com"];
function I(e) {
  if (typeof e != "string") return null;
  const t = e.trim();
  if (!t) return null;
  try {
    const s = new URL(t), r = s.protocol === "https:", l = s.protocol === "http:" && (s.hostname === "localhost" || s.hostname === "127.0.0.1");
    return r || l ? s.toString() : null;
  } catch {
    return null;
  }
}
const E = [
  "校長室",
  "教務處",
  "學務處",
  "總務處",
  "人事室",
  "會計室",
  "輔導室",
  "幼兒園",
  "其他"
], b = {
  finance: {
    id: "finance",
    name: "利澤國小基金預算管理系統",
    shortName: "財務預算",
    description: "年度校務基本資料、歲入歲出、預算書表與議會報表填報系統",
    url: "https://ltps-finance-budget.mihsia.workers.dev",
    targetProjectId: "ltps-finance-budget",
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
    url: "https://ltps-finance-budget.mihsia.workers.dev/board",
    targetProjectId: "ltps-finance-budget",
    accountViewerModules: [],
    roles: [
      { key: "admin", label: "管理者", shortCode: "a", isAdmin: !0, supportsModules: !1 },
      { key: "viewer", label: "檢視人員", shortCode: "v", isAdmin: !1, supportsModules: !1 }
    ],
    modules: []
  },
  patrol: {
    id: "patrol",
    name: "利澤國小教學巡堂系統",
    shortName: "校園巡堂",
    description: "課表管理、日常巡堂紀錄、缺曠與校園事件通報",
    url: "https://campus-patrol.mihsia.workers.dev",
    targetProjectId: "ltps-campus-patrol-73d3d",
    accountViewerModules: [],
    roles: [
      { key: "admin", label: "系統管理員", shortCode: "a", isAdmin: !0, supportsModules: !1 },
      { key: "user", label: "巡堂人員", shortCode: "u", isAdmin: !1, supportsModules: !1 }
    ],
    modules: []
  },
  portal: {
    id: "portal",
    name: "LTPS 系統入口",
    shortName: "系統入口",
    description: "利澤國小校務系統統一入口儀表板、系統公告與操作手冊",
    url: "https://ltps-portal.mihsia.workers.dev",
    targetProjectId: "ltps-portal",
    accountViewerModules: [],
    roles: [
      { key: "admin", label: "入口管理員", shortCode: "a", isAdmin: !0, supportsModules: !1 },
      { key: "user", label: "教職員", shortCode: "u", isAdmin: !1, supportsModules: !1 }
    ],
    modules: []
  }
}, S = {
  a: "admin",
  e: "editor",
  u: "user",
  v: "viewer"
};
function M(e, t) {
  if (!e) return null;
  const s = t == null ? void 0 : t.roles.find((r) => r.shortCode === e || r.key === e);
  return s ? s.key : S[e] || e;
}
function L(e, t) {
  if (!Array.isArray(e) || e.length === 0) return [];
  const s = /* @__PURE__ */ new Map();
  return ((t == null ? void 0 : t.modules) || []).forEach((r) => {
    s.set(r.shortCode, r.key), s.set(r.key, r.key);
  }), [...new Set(e.map((r) => s.get(r) || r))];
}
function w(e, t) {
  if (!e) return !1;
  const s = t == null ? void 0 : t.roles.find((r) => r.key === e);
  return s ? !!s.isAdmin : e === "admin";
}
const p = {
  allowed: !1,
  isSuperAdmin: !1,
  isAppAdmin: !1,
  role: null,
  modules: []
};
function H({
  profileState: e,
  account: t,
  appId: s,
  appConfig: r
}) {
  var a;
  if (e === "signed-out")
    return { ...p, code: "not-signed-in", reason: "請先登入後再操作。" };
  if (e === "loading")
    return { ...p, code: "profile-loading", reason: "正在確認帳號權限，請稍候。" };
  if (e === "missing" || !t)
    return { ...p, code: "profile-missing", reason: "找不到此帳號的權限資料，請聯絡系統管理員。" };
  if (e === "error")
    return { ...p, code: "profile-error", reason: "無法確認帳號權限，請稍後再試或聯絡系統管理員。" };
  if (t.globalStatus !== "active")
    return {
      ...p,
      code: "global-disabled",
      reason: "此帳號已全校停用，請聯絡系統管理員。"
    };
  const l = !!t.isSuperAdmin;
  if (!s)
    return {
      allowed: !0,
      code: "access-granted",
      reason: null,
      isSuperAdmin: l,
      isAppAdmin: l,
      role: l ? "super-admin" : null,
      modules: []
    };
  const o = r || b[s] || null, n = (a = t.apps) == null ? void 0 : a[s];
  return l ? {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !0,
    isAppAdmin: !0,
    role: (n == null ? void 0 : n.role) || "admin",
    modules: []
  } : n ? n.status !== "active" ? {
    ...p,
    code: "app-disabled",
    reason: `此帳號在「${(o == null ? void 0 : o.name) || s}」的權限已停用，請聯絡系統管理員。`
  } : {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !1,
    isAppAdmin: w(n.role, o),
    role: n.role,
    modules: Array.isArray(n.modules) ? [...n.modules] : []
  } : {
    ...p,
    code: "app-denied",
    reason: `此帳號尚未開通「${(o == null ? void 0 : o.name) || s}」使用權限，請聯絡系統管理員。`
  };
}
function U(e, t, s) {
  var u;
  if (!e || e.g !== 1)
    return {
      ...p,
      code: e ? "global-disabled" : "profile-missing",
      reason: e ? "此帳號已全校停用，請聯絡系統管理員。" : "找不到此帳號的權限資料，請聯絡系統管理員。"
    };
  const r = s || b[t] || null, l = e.sa === 1, o = (u = e.apps) == null ? void 0 : u[t], n = M(o == null ? void 0 : o.r, r);
  return l ? {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !0,
    isAppAdmin: !0,
    role: n || "admin",
    modules: []
  } : !o || !n ? {
    ...p,
    code: "app-denied",
    reason: `此帳號尚未開通「${(r == null ? void 0 : r.name) || t}」使用權限，請聯絡系統管理員。`
  } : {
    allowed: !0,
    code: "access-granted",
    reason: null,
    isSuperAdmin: !1,
    isAppAdmin: w(n, r),
    role: n,
    modules: L(o.m, r)
  };
}
function $(e, t) {
  return e != null && e.allowed ? e.isSuperAdmin || e.isAppAdmin || e.modules.includes(t) : !1;
}
class T extends Error {
  constructor({ credential: s, email: r }) {
    super("這個 Google 帳號已對應現有的密碼帳號，請輸入原密碼以完成連結");
    A(this, "code", "auth/account-exists-with-different-credential");
    A(this, "credential");
    A(this, "email");
    this.name = "GoogleLinkRequiredError", this.credential = s, this.email = r;
  }
}
const D = {
  error: null,
  pendingCredential: null,
  pendingEmail: null
};
function q(e, t) {
  switch (t.type) {
    case "set-error":
      return { ...e, error: t.error };
    case "link-required":
      return {
        error: null,
        pendingCredential: t.credential,
        pendingEmail: t.email
      };
    case "google-login-succeeded":
    case "password-login-succeeded":
    case "cancel-link":
    case "logout":
      return D;
    default:
      return e;
  }
}
function C(e, { stage: t } = {}) {
  return e ? e === "auth/popup-closed-by-user" || e === "auth/cancelled-popup-request" ? null : e === "auth/popup-blocked" ? "瀏覽器阻擋了 Google 登入視窗，請允許彈出視窗後再試" : e === "auth/credential-already-use" || e === "auth/credential-already-in-use" ? "此 Google 帳號已連結至其他使用者，請聯絡系統管理員" : e === "auth/user-disabled" ? "此帳號已停用，請聯絡系統管理員" : e === "auth/invalid-credential" || e === "auth/wrong-password" || e === "auth/user-not-found" ? t === "link" ? "原密碼不正確，請重新輸入以完成連結" : "帳號或密碼不正確" : e === "auth/too-many-requests" ? "嘗試次數過多，請稍後再試" : e === "auth/network-request-failed" ? "網路連線異常，請確認網路狀態後再試" : e === "auth/blocking-function-error-response" || e === "auth/internal-error" ? "此帳號尚未建立或已停用，請聯絡系統管理員。" : `登入失敗（${e}）` : "登入失敗，請稍後再試";
}
async function F({
  auth: e,
  provider: t,
  signInWithPopup: s,
  credentialFromError: r
}) {
  var l;
  try {
    return await s(e, t);
  } catch (o) {
    const n = o;
    if ((n == null ? void 0 : n.code) === "auth/popup-closed-by-user" || (n == null ? void 0 : n.code) === "auth/cancelled-popup-request")
      return null;
    if ((n == null ? void 0 : n.code) === "auth/account-exists-with-different-credential") {
      const u = r(o), a = ((l = n.customData) == null ? void 0 : l.email) || "";
      if (u && a)
        throw new T({ credential: u, email: a });
    }
    throw o;
  }
}
async function B({
  auth: e,
  email: t,
  password: s,
  pendingCredential: r,
  signInWithEmailAndPassword: l,
  linkWithCredential: o,
  signOut: n
}) {
  let u;
  try {
    u = await l(e, t, s);
  } catch (a) {
    const d = a;
    throw d.stage = "sign-in", a;
  }
  if (r)
    try {
      await o(u.user, r);
    } catch (a) {
      await n(e).catch(() => {
      });
      const d = a;
      throw d.stage = "link", a;
    }
  return u;
}
function R(e) {
  const t = (s) => {
    const r = _(e, s);
    return async (l) => (await r(l)).data;
  };
  return {
    getMyAccess: (s = null) => t("accounts_getMyAccess")({ appId: s }),
    issueAppToken: (s) => t("accounts_issueAppToken")({ appId: s }),
    listAppAccounts: (s) => t("accounts_list")({ mode: "app", appId: s }),
    listHubAccounts: () => t("accounts_list")({ mode: "hub" }),
    createAccount: t("accounts_create"),
    updateAccount: t("accounts_update"),
    setAppStatus: t("accounts_setAppStatus"),
    setGlobalStatus: t("accounts_setGlobalStatus"),
    setSuperAdmin: t("accounts_setSuperAdmin"),
    importAccounts: t("accounts_import"),
    listApps: () => t("accounts_listApps")({}),
    upsertApp: t("accounts_upsertApp"),
    deleteApp: (s) => t("accounts_deleteApp")({ appId: s }),
    listLogs: (s = {}) => t("accounts_listLogs")(s)
  };
}
const V = ["姓名", "帳號", "處室", "職稱", "權限", "負責模組"], P = {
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
function f(e) {
  return e == null ? "" : String(e).trim();
}
function W(e, t) {
  const s = t.utils.book_new(), r = (e.modules || []).length > 0, l = e.roles.find((i) => i.isAdmin) || e.roles[0], o = e.roles.find((i) => !i.isAdmin) || e.roles[0], n = r ? ["姓名", "帳號", "處室", "職稱", "權限", "負責模組"] : ["姓名", "帳號", "處室", "職稱", "權限"], u = r ? e.modules.slice(0, 2).map((i) => i.label).join("、") : "", a = [
    n,
    r ? ["王小明", "wang.xm", "總務處", "出納組長", (o == null ? void 0 : o.label) || "", u] : ["王小明", "wang.xm", "教務處", "教學組長", (o == null ? void 0 : o.label) || ""],
    r ? ["陳小華", "chen.xh", "教務處", "教務主任", (l == null ? void 0 : l.label) || "", ""] : ["陳小華", "chen.xh", "教務處", "教務主任", (l == null ? void 0 : l.label) || ""]
  ], d = t.utils.aoa_to_sheet(a);
  d["!cols"] = r ? [{ wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 30 }] : [{ wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 12 }], t.utils.book_append_sheet(s, d, "帳號匯入範本");
  const c = e.roles.map((i) => `「${i.label}」`).join("、"), m = [
    ["欄位", "說明"],
    ["系統", `${e.name}（${e.id}）`],
    ["姓名", "必填。"],
    ["帳號", `必填。只輸入 @ 之前的部分會自動補上「${k}」；若為其他網域請輸入完整 Email。若此 Email 已在全校帳號名單中，會直接為其開通本系統權限。`],
    ["處室", `必填，請填入以下其中一項：${E.join("、")}。`],
    ["職稱", "選填（例如：教務主任、教學組長）。"],
    ["權限", `必填，請填入：${c}。`]
  ];
  r && (m.push(["負責模組", "僅非管理者角色需要填寫；管理者可存取全部模組，留空即可。多個模組請用頓號（、）或逗號分隔。"]), m.push(["可填入的模組名稱", e.modules.map((i) => i.label).join("、")]));
  const h = t.utils.aoa_to_sheet(m);
  return h["!cols"] = [{ wch: 18 }, { wch: 76 }], t.utils.book_append_sheet(s, h, "填寫說明"), s;
}
function z(e, t) {
  var a, d;
  const s = (a = e == null ? void 0 : e.SheetNames) == null ? void 0 : a[0], r = s && ((d = e == null ? void 0 : e.Sheets) == null ? void 0 : d[s]);
  if (!r) return { rows: [], error: "找不到工作表內容，請確認檔案格式正確。" };
  const l = t.utils.sheet_to_json(r, { header: 1, defval: "" });
  if (l.length === 0) return { rows: [], error: "檔案是空的，請至少填寫一筆帳號資料。" };
  const n = l[0].map((c) => f(c)).map((c) => P[c] || null);
  if (!n.includes("name") || !n.includes("account"))
    return {
      rows: [],
      error: "找不到「姓名」或「帳號」欄位標題，請使用「下載範例檔」提供的範本格式。"
    };
  const u = l.slice(1).map((c) => {
    const m = {
      name: "",
      account: "",
      dept: "",
      jobTitle: "",
      role: "",
      modules: ""
    };
    return n.forEach((h, i) => {
      h && (m[h] = f(c[i]));
    }), m;
  }).filter((c) => c.name || c.account);
  return u.length === 0 ? { rows: [], error: "找不到任何帳號資料列，請確認範本中至少有一筆資料。" } : { rows: u, error: null };
}
export {
  v as A,
  b as D,
  G as E,
  T as G,
  O as H,
  E as V,
  V as a,
  k as b,
  x as c,
  W as d,
  B as e,
  R as f,
  L as g,
  M as h,
  H as i,
  U as j,
  $ as k,
  D as l,
  C as m,
  F as n,
  z as p,
  q as r,
  I as s
};
