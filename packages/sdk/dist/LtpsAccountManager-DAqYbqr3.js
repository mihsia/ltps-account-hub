import { jsx as a, jsxs as s, Fragment as ce } from "react/jsx-runtime";
import { createContext as jl, useMemo as H, useState as p, useReducer as Fl, useCallback as K, useEffect as ol, useContext as xl, useRef as Dl } from "react";
import { signInWithCustomToken as Gl, signOut as ge, onAuthStateChanged as Bl, GoogleAuthProvider as al, signInWithPopup as _l, linkWithCredential as Hl, signInWithEmailAndPassword as Rl } from "firebase/auth";
import { onSnapshot as Wl, doc as Il } from "firebase/firestore";
import { f as cl, r as Ol, l as zl, i as sl, s as Vl, G as Xl, m as nl, e as ql, k as Jl, D as de, V as q, E as je, d as Ql, p as Yl } from "./importXlsx-CuAOkRlr.js";
const dl = jl(null);
function tt({
  auth: n,
  functions: u,
  accountsDb: C = null,
  targetAppAuth: P = null,
  appId: x = null,
  isConfigured: Y = !!(n && u),
  children: pe
}) {
  const D = H(
    () => u ? cl(u) : null,
    [u]
  ), [b, m] = p(() => ({
    user: null,
    account: null,
    appConfig: null,
    claims: null,
    profileState: Y ? "loading" : "signed-out",
    loading: Y
  })), [j, E] = Fl(Ol, zl), R = K(
    async (o, N = !1) => {
      if (D)
        try {
          N && await o.getIdToken(!0);
          const v = await D.getMyAccess(x);
          v.claimsSynced && await o.getIdToken(!0);
          let S = null;
          if (v.exists && v.account && P && x)
            if (sl({
              profileState: "ready",
              account: v.account,
              appId: x,
              appConfig: v.appConfig
            }).allowed) {
              const W = await D.issueAppToken(x);
              await Gl(P, W.customToken), S = W.claims;
            } else P.currentUser && await ge(P).catch(() => {
            });
          else
            S = (await o.getIdTokenResult()).claims || null;
          m({
            user: o,
            account: v.exists ? v.account : null,
            appConfig: v.appConfig || null,
            claims: S,
            profileState: v.exists ? "ready" : "missing",
            loading: !1
          });
        } catch {
          m({
            user: o,
            account: null,
            appConfig: null,
            claims: null,
            profileState: "error",
            loading: !1
          });
        }
    },
    [D, x, P]
  );
  ol(() => {
    if (!Y || !n || !D) {
      m({
        user: null,
        account: null,
        appConfig: null,
        claims: null,
        profileState: "signed-out",
        loading: !1
      });
      return;
    }
    let o = !1, N = null, v = null;
    const S = Bl(
      n,
      (B) => {
        if (N == null || N(), N = null, v = null, !o) {
          if (!B) {
            m({
              user: null,
              account: null,
              appConfig: null,
              claims: null,
              profileState: "signed-out",
              loading: !1
            });
            return;
          }
          m((W) => ({
            ...W,
            user: B,
            profileState: "loading",
            loading: !0
          })), R(B, !1), C && (N = Wl(
            Il(C, "accounts", B.uid),
            (W) => {
              if (o || !W.exists()) return;
              const ae = W.data(), he = typeof ae.claimsVersion == "number" ? ae.claimsVersion : 1;
              v !== null && he !== v && R(B, !0), v = he;
            },
            () => {
            }
          ));
        }
      },
      () => {
        o || m({
          user: null,
          account: null,
          appConfig: null,
          claims: null,
          profileState: "error",
          loading: !1
        });
      }
    );
    return () => {
      o = !0, N == null || N(), S();
    };
  }, [Y, n, D, C, R]);
  const G = H(
    () => sl({
      profileState: b.profileState,
      account: b.account,
      appId: x,
      appConfig: b.appConfig
    }),
    [b.profileState, b.account, x, b.appConfig]
  ), U = K(async () => {
    if (!(!n || j.pendingCredential)) {
      E({ type: "set-error", error: null });
      try {
        const o = new al();
        o.setCustomParameters({ prompt: "select_account" }), await Vl({
          auth: n,
          provider: o,
          signInWithPopup: _l,
          credentialFromError: al.credentialFromError
        }), E({ type: "google-login-succeeded" });
      } catch (o) {
        if (o instanceof Xl)
          E({ type: "link-required", credential: o.credential, email: o.email });
        else {
          const N = o;
          E({ type: "set-error", error: nl(N == null ? void 0 : N.code) });
        }
        throw o;
      }
    }
  }, [n, j.pendingCredential]), ee = K(
    async (o, N) => {
      if (n) {
        E({ type: "set-error", error: null });
        try {
          await ql({
            auth: n,
            email: o,
            password: N,
            pendingCredential: j.pendingCredential,
            signInWithEmailAndPassword: Rl,
            linkWithCredential: Hl,
            signOut: ge
          }), E({ type: "password-login-succeeded" });
        } catch (v) {
          const S = v;
          throw E({ type: "set-error", error: nl(S == null ? void 0 : S.code, { stage: S == null ? void 0 : S.stage }) }), v;
        }
      }
    },
    [n, j.pendingCredential]
  ), le = K(() => {
    E({ type: "cancel-link" });
  }, []), te = K(async () => {
    E({ type: "logout" }), await Promise.all([
      n ? ge(n) : Promise.resolve(),
      P ? ge(P) : Promise.resolve()
    ]);
  }, [n, P]), M = K(async () => {
    b.user && await R(b.user, !0);
  }, [b.user, R]), fe = H(
    () => ({
      user: b.user,
      account: b.account,
      appConfig: b.appConfig,
      claims: b.claims,
      access: G,
      accessDeniedReason: G.reason,
      loading: b.loading,
      error: j.error,
      isSuperAdmin: G.isSuperAdmin,
      isAppAdmin: G.isAppAdmin,
      pendingGoogleEmail: j.pendingEmail,
      hasModule: (o) => Jl(G, o),
      loginWithGoogle: U,
      loginWithPassword: ee,
      cancelGoogleLink: le,
      logout: te,
      refreshAccess: M,
      client: D
    }),
    [
      b.user,
      b.account,
      b.appConfig,
      b.claims,
      b.loading,
      G,
      j.error,
      j.pendingEmail,
      U,
      ee,
      le,
      te,
      M,
      D
    ]
  );
  return /* @__PURE__ */ a(dl.Provider, { value: fe, children: pe });
}
function at() {
  const n = xl(dl);
  if (!n) throw new Error("useLtpsAuth must be used within LtpsAuthProvider");
  return n;
}
const Fe = "__custom__", il = 4;
function rl(n, u) {
  const C = n.trim();
  return u === Fe ? C.toLowerCase() : `${C}@${u}`.toLowerCase();
}
function ue(n) {
  if (!n || n.roles.length === 0) return "user";
  const u = n.roles.find((C) => !C.isAdmin);
  return (u == null ? void 0 : u.key) || n.roles[0].key;
}
function J(n, u) {
  return (n == null ? void 0 : n.roles.find((C) => C.key === u)) || null;
}
function Q(n, u) {
  return n && typeof n == "object" && "message" in n && typeof n.message == "string" ? n.message : u;
}
function st({
  mode: n = "app",
  appId: u = "finance",
  functions: C = null,
  client: P = null,
  currentUid: x = null,
  hubUrl: Y,
  xlsxModule: pe,
  title: D,
  subtitle: b
}) {
  var Ye, Ze;
  const m = H(
    () => P || (C ? cl(C) : null),
    [P, C]
  ), [j, E] = p(!0), [R, G] = p(null), [U, ee] = p(!1), [le, te] = p(n === "hub"), [M, fe] = p([]), [o, N] = p(u), [v, S] = p(de[u] || null), [B, W] = p([]), [ae, he] = p([]), [Ne, ul] = p(""), [se, xe] = p("ALL"), [ne, pl] = p("all"), [De, T] = p(null), [Ge, L] = p(null), [ye, _] = p(null), [me, Ae] = p(null), [k, z] = p(null), [hl, Be] = p(null), [ml, be] = p(!1), [y, V] = p(() => ({
    name: "",
    emailLocal: "",
    emailDomain: je[0],
    dept: q[0],
    jobTitle: "",
    role: ue(de[u] || null),
    modules: []
  })), [bl, _e] = p(null), [He, Re] = p(!1), [We, we] = p(null), [A, ie] = p(null), [X, Ie] = p(u), [Se, ke] = p("editor"), [Oe, Ce] = p([]), [vl, Le] = p(null), ze = Dl(null), [w, re] = p(null), I = K(async () => {
    if (!m) {
      E(!1), G("尚未連接校級帳號管理服務。");
      return;
    }
    E(!0), G(null);
    try {
      if (n === "hub") {
        const e = await m.listHubAccounts();
        ee(e.canManage), te(!0), fe(e.apps), he(e.accounts);
        const t = e.apps.find((l) => l.id === o) || e.apps[0] || null;
        t && (S(t), N(t.id));
      } else {
        const e = await m.listAppAccounts(u);
        ee(e.canManage), te(e.isSuperAdmin), S(e.appConfig), W(e.accounts);
      }
    } catch (e) {
      G(Q(e, "無法載入帳號資料，請確認您的存取權限或稍後再試。"));
    } finally {
      E(!1);
    }
  }, [m, n, u, o]);
  ol(() => {
    I();
  }, [I]);
  const c = H(() => n === "hub" ? M.find((e) => e.id === o) || v || de[o] || null : v || de[u] || null, [n, M, o, v, u]), F = H(() => n === "hub" ? ae.map((e) => {
    var t;
    return {
      ...e,
      appAccess: ((t = e.apps) == null ? void 0 : t[o]) || null,
      allApps: e.apps || {}
    };
  }) : B.map((e) => ({
    ...e,
    allApps: e.appAccess ? { [u]: e.appAccess } : {}
  })), [n, ae, B, o, u]), ve = H(() => {
    const e = F.length;
    if (n === "hub") {
      const r = F.filter(($) => $.globalStatus === "active").length, d = F.filter(($) => $.isSuperAdmin && $.globalStatus === "active").length, g = F.filter(($) => $.globalStatus === "disabled").length;
      return { total: e, active: r, admins: d, disabled: g };
    }
    const t = F.filter((r) => {
      var d;
      return r.globalStatus === "active" && ((d = r.appAccess) == null ? void 0 : d.status) === "active";
    }).length, l = F.filter((r) => {
      var g;
      if (r.globalStatus !== "active" || ((g = r.appAccess) == null ? void 0 : g.status) !== "active") return !1;
      const d = J(c, r.appAccess.role);
      return !!(d != null && d.isAdmin || r.isSuperAdmin);
    }).length, i = e - t;
    return { total: e, active: t, admins: l, disabled: i };
  }, [F, n, c]), Ve = H(() => {
    const e = Ne.trim().toLowerCase();
    return F.filter((t) => {
      var r, d, g;
      if (se !== "ALL" && (t.dept || "其他") !== se) return !1;
      const l = n === "hub" ? t.globalStatus === "active" : t.globalStatus === "active" && ((r = t.appAccess) == null ? void 0 : r.status) === "active", i = n === "hub" ? t.isSuperAdmin : !!((g = J(c, (d = t.appAccess) == null ? void 0 : d.role)) != null && g.isAdmin || t.isSuperAdmin);
      return ne === "active" && !l || ne === "disabled" && l || ne === "admin" && (!l || !i) ? !1 : e ? t.name.toLowerCase().includes(e) || t.email.toLowerCase().includes(e) || (t.dept || "").toLowerCase().includes(e) || (t.jobTitle || "").toLowerCase().includes(e) : !0;
    });
  }, [F, Ne, se, ne, n, c]), Xe = H(() => {
    const e = /* @__PURE__ */ new Map();
    q.forEach((l, i) => e.set(l, i));
    const t = /* @__PURE__ */ new Map();
    return Ve.forEach((l) => {
      const i = l.dept || "其他", r = t.get(i) || [];
      r.push(l), t.set(i, r);
    }), Array.from(t.entries()).sort(([l], [i]) => {
      const r = e.has(l) ? e.get(l) : 99, d = e.has(i) ? e.get(i) : 99;
      return r !== d ? r - d : l.localeCompare(i, "zh-Hant");
    }).map(([l, i]) => ({ dept: l, items: i }));
  }, [Ve]), qe = H(() => {
    const e = /* @__PURE__ */ new Set();
    return F.forEach((t) => e.add(t.dept || "其他")), q.filter((t) => e.has(t));
  }, [F]), gl = () => {
    we(null), _e(null), V({
      name: "",
      emailLocal: "",
      emailDomain: je[0],
      dept: q[0],
      jobTitle: "",
      role: ue(c),
      modules: []
    }), be(!0);
  }, fl = async () => {
    if (!m) return;
    Re(!0), we(null), L(null);
    const e = rl(y.emailLocal, y.emailDomain);
    try {
      const t = n === "app" ? u : o, l = await m.createAccount({
        appId: t,
        name: y.name,
        email: e,
        dept: y.dept,
        jobTitle: y.jobTitle,
        role: y.role,
        modules: y.modules
      });
      be(!1), L(
        l.attachedExisting ? `已為既有校內帳號（${e}）開通「${(c == null ? void 0 : c.shortName) || t}」權限。` : `帳號 ${e} 已建立，現在可使用 Google 帳號登入系統。`
      ), await I();
    } catch (t) {
      we(Q(t, "新增帳號失敗，請檢查欄位後再試。"));
    } finally {
      Re(!1);
    }
  }, Nl = (e) => {
    var t, l;
    T(null), L(null), Ae(e.uid), Be(null), z({
      name: e.name,
      dept: e.dept || q[0],
      jobTitle: e.jobTitle || "",
      role: ((t = e.appAccess) == null ? void 0 : t.role) || ue(c),
      modules: [...((l = e.appAccess) == null ? void 0 : l.modules) || []]
    });
  }, yl = async () => {
    if (!(!m || !me || !k)) {
      _(me), T(null), L(null);
      try {
        await m.updateAccount({
          uid: me,
          appId: n === "app" ? u : null,
          name: k.name,
          dept: k.dept,
          jobTitle: k.jobTitle,
          ...n === "app" ? { role: k.role, modules: k.modules } : {}
        }), Ae(null), z(null), L("帳號資料與權限已更新。"), await I();
      } catch (e) {
        T(Q(e, "更新失敗，請稍後再試。"));
      } finally {
        _(null);
      }
    }
  }, Je = async (e, t, l) => {
    if (m) {
      _(e), T(null), L(null);
      try {
        await m.setAppStatus({ uid: e, appId: t, status: l }), L(l === "disabled" ? "已停用該帳號在本系統的權限（不影響其他校務系統）。" : "已重新啟用該帳號在本系統的權限。"), await I();
      } catch (i) {
        T(Q(i, "狀態更新失敗。"));
      } finally {
        _(null);
      }
    }
  }, Al = async (e, t) => {
    if (m) {
      _(e), T(null), L(null);
      try {
        await m.setGlobalStatus({ uid: e, status: t }), L(t === "disabled" ? "已執行全校停用並撤銷登入工作階段。" : "已重新啟用全校帳號。"), await I();
      } catch (l) {
        T(Q(l, "全校狀態更新失敗。"));
      } finally {
        _(null);
      }
    }
  }, wl = async (e, t) => {
    if (m) {
      _(e), T(null), L(null);
      try {
        await m.setSuperAdmin({ uid: e, isSuperAdmin: t }), L(t ? "已授予校級超級管理員身分。" : "已移除校級超級管理員身分。"), await I();
      } catch (l) {
        T(Q(l, "校級超管設定失敗。"));
      } finally {
        _(null);
      }
    }
  }, Sl = (e, t) => {
    var r;
    const l = M.find((d) => d.id === o) || M[0];
    if (!l) return;
    const i = (r = e.apps) == null ? void 0 : r[l.id];
    ie(e), Ie(l.id), ke((i == null ? void 0 : i.role) || ue(l)), Ce([...(i == null ? void 0 : i.modules) || []]), Le(null);
  }, kl = (e) => {
    var i;
    Ie(e);
    const t = M.find((r) => r.id === e) || null, l = (i = A == null ? void 0 : A.apps) == null ? void 0 : i[e];
    ke((l == null ? void 0 : l.role) || ue(t)), Ce([...(l == null ? void 0 : l.modules) || []]), Le(null);
  }, Cl = async () => {
    var e, t;
    if (!(!m || !A)) {
      _(A.uid), T(null), L(null);
      try {
        await m.updateAccount({
          uid: A.uid,
          appId: X,
          name: A.name,
          dept: A.dept || q[0],
          jobTitle: A.jobTitle || "",
          role: Se,
          modules: Oe
        }), ((t = (e = A.apps) == null ? void 0 : e[X]) == null ? void 0 : t.status) === "disabled" && await m.setAppStatus({
          uid: A.uid,
          appId: X,
          status: "active"
        }), ie(null), L("已更新該帳號的系統權限並同步憑證。"), await I();
      } catch (l) {
        T(Q(l, "儲存系統權限失敗。"));
      } finally {
        _(null);
      }
    }
  }, Qe = async () => {
    if (pe) return pe;
    const e = await import("xlsx");
    return e.default || e;
  }, Ll = async () => {
    if (c)
      try {
        const e = await Qe(), t = Ql(c, e);
        e.writeFile(t, `${c.shortName || c.id}-帳號匯入範本.xlsx`);
      } catch {
        T("無法載入 Excel 匯出套件（xlsx），請確認已安裝相依套件。");
      }
  }, El = async (e) => {
    var l;
    const t = (l = e.target.files) == null ? void 0 : l[0];
    if (e.target.value = "", !(!t || !m)) {
      re({ status: "parsing" }), T(null), L(null);
      try {
        const i = await Qe(), r = await t.arrayBuffer(), d = i.read(r, { type: "array" }), g = Yl(d, i);
        if (g.error) {
          re({ status: "error", error: g.error });
          return;
        }
        re({ status: "uploading" });
        const $ = n === "app" ? u : o, oe = await m.importAccounts({ appId: $, rows: g.rows });
        re({ status: "done", results: oe.results }), await I();
      } catch (i) {
        re({ status: "error", error: Q(i, "匯入失敗，請確認檔案格式後再試。") });
      }
    }
  }, Ml = (e, t) => {
    if (!t || t.length === 0) return null;
    const l = t.map((d) => {
      var g;
      return ((g = e == null ? void 0 : e.modules.find(($) => $.key === d)) == null ? void 0 : g.label) || d;
    }), i = l.slice(0, il), r = l.slice(il);
    return /* @__PURE__ */ s(ce, { children: [
      i.map((d) => /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-accent", children: d }, d)),
      r.length > 0 && /* @__PURE__ */ s("span", { className: "ltps-ah-badge ltps-ah-badge-neutral", title: r.join("、"), children: [
        "+",
        r.length
      ] })
    ] });
  }, Ee = (e, t, l, i) => {
    if (!e || e.modules.length === 0) return null;
    const r = e.modules.find((d) => d.key === i);
    return /* @__PURE__ */ s("div", { className: "ltps-ah-module-grid", children: [
      /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: e.modules.map((d) => {
        const g = t.includes(d.key);
        return /* @__PURE__ */ a(
          "button",
          {
            type: "button",
            className: `ltps-ah-chip${g ? " is-active" : ""}`,
            onClick: () => l(d.key),
            children: d.label
          },
          d.key
        );
      }) }),
      /* @__PURE__ */ a("div", { className: "ltps-ah-module-desc", children: r ? /* @__PURE__ */ s(ce, { children: [
        /* @__PURE__ */ a("div", { style: { fontWeight: 700, color: "var(--ltps-ah-ink)", marginBottom: 2 }, children: r.label }),
        /* @__PURE__ */ a("div", { children: r.desc || "此模組無額外說明" })
      ] }) : "點選左側模組即可勾選並查看功能說明" })
    ] });
  }, Tl = D || (n === "hub" ? "全校教職員帳號與權限管理" : `${(c == null ? void 0 : c.shortName) || u} 帳號管理`), $l = b || (n === "hub" ? "統一管理全校教職員主檔、跨系統權限指派、校級超管與離職全校停權。" : "由全校統一帳號中心提供；本頁異動僅影響本系統權限，不影響教職員在其他校務系統的登入。"), Z = M.find((e) => e.id === X) || null, Me = J(Z, Se), Te = J(c, y.role), $e = J(c, k == null ? void 0 : k.role);
  return /* @__PURE__ */ s("div", { className: "ltps-ah-root", children: [
    /* @__PURE__ */ s("div", { className: "ltps-ah-header", children: [
      /* @__PURE__ */ s("div", { children: [
        /* @__PURE__ */ a("h2", { className: "ltps-ah-title", children: Tl }),
        /* @__PURE__ */ a("p", { className: "ltps-ah-subtitle", children: $l })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-actions", children: [
        U && /* @__PURE__ */ s(ce, { children: [
          /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-primary", onClick: gl, children: "＋ 新增帳號" }),
          /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn", onClick: () => void Ll(), children: "下載範例檔" }),
          /* @__PURE__ */ a(
            "button",
            {
              type: "button",
              className: "ltps-ah-btn",
              onClick: () => {
                var e;
                return (e = ze.current) == null ? void 0 : e.click();
              },
              disabled: (w == null ? void 0 : w.status) === "parsing" || (w == null ? void 0 : w.status) === "uploading",
              children: "匯入 Excel"
            }
          ),
          /* @__PURE__ */ a(
            "input",
            {
              ref: ze,
              type: "file",
              accept: ".xlsx,.xls",
              style: { display: "none" },
              onChange: (e) => void El(e)
            }
          )
        ] }),
        n === "app" && le && Y && /* @__PURE__ */ a("a", { className: "ltps-ah-btn", href: Y, target: "_blank", rel: "noreferrer", children: "開啟全校帳號管理後台 ↗" })
      ] })
    ] }),
    !U && !j && !R && /* @__PURE__ */ a("div", { className: "ltps-ah-banner ltps-ah-banner-info", children: "目前為唯讀檢視模式；新增、編輯或停用帳號需具備本系統管理者或校級超級管理員身分。" }),
    R && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
      "⚠ ",
      R
    ] }),
    De && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
      "⚠ ",
      De
    ] }),
    Ge && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-ok", children: [
      "✓ ",
      Ge
    ] }),
    w && /* @__PURE__ */ s("div", { className: `ltps-ah-banner ${w.status === "error" ? "ltps-ah-banner-error" : "ltps-ah-banner-info"}`, children: [
      w.status === "parsing" && "正在解析 Excel 檔案…",
      w.status === "uploading" && "正在批次建立與同步權限，請稍候…",
      w.status === "error" && `⚠ 匯入失敗：${w.error}`,
      w.status === "done" && (() => {
        const e = w.results.filter((i) => i.ok).length, t = w.results.filter((i) => i.ok && i.attachedExisting).length, l = w.results.filter((i) => !i.ok);
        return /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ s("strong", { children: [
            "批次匯入完成：成功 ",
            e,
            " 筆（其中 ",
            t,
            " 筆直接開通既有校內帳號），失敗 ",
            l.length,
            " 筆。"
          ] }),
          l.length > 0 && /* @__PURE__ */ a("ul", { style: { margin: "6px 0 0 18px", padding: 0 }, children: l.map((i) => /* @__PURE__ */ s("li", { children: [
            "第 ",
            i.row,
            " 列（",
            i.name || i.email || "未填寫",
            "）：",
            i.error
          ] }, `${i.row}-${i.email}`)) })
        ] });
      })()
    ] }),
    /* @__PURE__ */ s("div", { className: "ltps-ah-stats", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: n === "hub" ? "全校帳號數" : "本系統帳號數" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", children: ve.total })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: "啟用中" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-accent)" }, children: ve.active })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: n === "hub" ? "校級超級管理員" : "管理者" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-purple)" }, children: ve.admins })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: "已停用" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-danger)" }, children: ve.disabled })
      ] })
    ] }),
    /* @__PURE__ */ s("div", { className: "ltps-ah-toolbar", children: [
      /* @__PURE__ */ a(
        "input",
        {
          type: "search",
          "aria-label": "搜尋姓名、Email、處室或職稱",
          className: "ltps-ah-input ltps-ah-search",
          placeholder: "搜尋姓名、Email、處室或職稱…",
          value: Ne,
          onChange: (e) => ul(e.target.value)
        }
      ),
      n === "hub" && M.length > 0 && /* @__PURE__ */ a(
        "select",
        {
          "aria-label": "預設新增與匯入目標系統",
          className: "ltps-ah-select",
          style: { width: 190 },
          value: o,
          onChange: (e) => N(e.target.value),
          children: M.map((e) => /* @__PURE__ */ s("option", { value: e.id, children: [
            "匯入／新增目標：",
            e.shortName
          ] }, e.id))
        }
      ),
      /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: [
        ["all", "全部"],
        ["active", "啟用中"],
        ["admin", n === "hub" ? "校級超管" : "管理者"],
        ["disabled", "已停用"]
      ].map(([e, t]) => /* @__PURE__ */ a(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${ne === e ? " is-active" : ""}`,
          onClick: () => pl(e),
          children: t
        },
        e
      )) })
    ] }),
    qe.length > 1 && /* @__PURE__ */ s("div", { className: "ltps-ah-filter-group", style: { marginBottom: 14 }, children: [
      /* @__PURE__ */ a(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${se === "ALL" ? " is-active" : ""}`,
          onClick: () => xe("ALL"),
          children: "全部處室"
        }
      ),
      qe.map((e) => /* @__PURE__ */ a(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${se === e ? " is-active" : ""}`,
          onClick: () => xe(e),
          children: e
        },
        e
      ))
    ] }),
    j ? /* @__PURE__ */ a("div", { className: "ltps-ah-card ltps-ah-empty", children: "正在載入帳號資料…" }) : Xe.length === 0 ? /* @__PURE__ */ a("div", { className: "ltps-ah-card ltps-ah-empty", children: "目前沒有符合條件的帳號資料。" }) : Xe.map(({ dept: e, items: t }) => /* @__PURE__ */ s("div", { className: "ltps-ah-card", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-group-header", children: [
        /* @__PURE__ */ a("span", { children: e }),
        /* @__PURE__ */ s("span", { style: { fontWeight: 500, color: "var(--ltps-ah-ink-muted)" }, children: [
          t.length,
          " 人"
        ] })
      ] }),
      t.map((l) => {
        var Ke, Ue, el;
        const i = !!(x && l.uid === x), r = ye === l.uid, d = me === l.uid, g = l.globalStatus !== "active", $ = n === "app" && ((Ke = l.appAccess) == null ? void 0 : Ke.status) !== "active", oe = !le && l.isSuperAdmin;
        return /* @__PURE__ */ s(
          "div",
          {
            className: `ltps-ah-row${g || $ ? " is-disabled" : ""}`,
            children: [
              /* @__PURE__ */ s("div", { className: "ltps-ah-row-main", children: [
                /* @__PURE__ */ s("div", { className: "ltps-ah-person", children: [
                  /* @__PURE__ */ s("div", { className: "ltps-ah-person-name", children: [
                    /* @__PURE__ */ a("span", { children: l.name }),
                    l.jobTitle && /* @__PURE__ */ a("span", { style: { fontSize: 12, fontWeight: 500, color: "var(--ltps-ah-ink-muted)" }, children: l.jobTitle }),
                    l.isSuperAdmin && /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-super", children: "校級超管" }),
                    g && /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-danger", children: "全校停用" }),
                    !g && $ && /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-warn", children: "本系統已停權" })
                  ] }),
                  /* @__PURE__ */ a("div", { className: "ltps-ah-person-email", children: l.email })
                ] }),
                /* @__PURE__ */ s("div", { className: "ltps-ah-badges", children: [
                  n === "app" && l.appAccess && /* @__PURE__ */ s(ce, { children: [
                    /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-neutral", children: ((Ue = J(c, l.appAccess.role)) == null ? void 0 : Ue.label) || l.appAccess.role }),
                    (el = J(c, l.appAccess.role)) != null && el.isAdmin ? /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-accent", children: "全部模組" }) : Ml(c, l.appAccess.modules)
                  ] }),
                  n === "hub" && Object.entries(l.allApps).map(([h, f]) => {
                    var tl;
                    const O = M.find((Pl) => Pl.id === h) || de[h] || null, ll = ((tl = J(O, f.role)) == null ? void 0 : tl.label) || f.role, Pe = f.status === "active";
                    return /* @__PURE__ */ s(
                      "span",
                      {
                        className: `ltps-ah-badge ${Pe ? "ltps-ah-badge-accent" : "ltps-ah-badge-neutral"}`,
                        title: `${(O == null ? void 0 : O.name) || h}：${ll}（${Pe ? "啟用" : "停權"}）`,
                        children: [
                          (O == null ? void 0 : O.shortName) || h,
                          " · ",
                          ll,
                          Pe ? "" : " (停)"
                        ]
                      },
                      h
                    );
                  })
                ] }),
                U && !d && /* @__PURE__ */ s("div", { className: "ltps-ah-row-actions", children: [
                  /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-sm",
                      disabled: r || oe,
                      title: oe ? "系統管理者無法修改校級超級管理員" : "編輯資料與權限",
                      onClick: () => Nl(l),
                      children: "編輯"
                    }
                  ),
                  n === "app" && l.appAccess && !g && /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: `ltps-ah-btn ltps-ah-btn-sm${l.appAccess.status === "active" ? " ltps-ah-btn-danger" : ""}`,
                      disabled: r || oe || (i || l.isBootstrap) && l.appAccess.status === "active",
                      onClick: () => {
                        var h;
                        return void Je(
                          l.uid,
                          u,
                          ((h = l.appAccess) == null ? void 0 : h.status) === "active" ? "disabled" : "active"
                        );
                      },
                      children: l.appAccess.status === "active" ? "停用本系統" : "啟用本系統"
                    }
                  ),
                  n === "hub" && /* @__PURE__ */ s(ce, { children: [
                    /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: "ltps-ah-btn ltps-ah-btn-sm",
                        disabled: r,
                        onClick: () => Sl({ ...l, apps: l.allApps }),
                        children: "指派系統"
                      }
                    ),
                    /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: "ltps-ah-btn ltps-ah-btn-sm",
                        disabled: r || l.isBootstrap || i && l.isSuperAdmin,
                        onClick: () => void wl(l.uid, !l.isSuperAdmin),
                        children: l.isSuperAdmin ? "取消超管" : "設為超管"
                      }
                    ),
                    /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: `ltps-ah-btn ltps-ah-btn-sm${l.globalStatus === "active" ? " ltps-ah-btn-danger" : ""}`,
                        disabled: r || l.isBootstrap || i && l.globalStatus === "active",
                        onClick: () => void Al(
                          l.uid,
                          l.globalStatus === "active" ? "disabled" : "active"
                        ),
                        children: l.globalStatus === "active" ? "全校停用" : "恢復啟用"
                      }
                    )
                  ] })
                ] })
              ] }),
              d && k && /* @__PURE__ */ s("div", { className: "ltps-ah-editor", children: [
                /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "姓名" }),
                    /* @__PURE__ */ a(
                      "input",
                      {
                        className: "ltps-ah-input",
                        value: k.name,
                        onChange: (h) => z((f) => f && { ...f, name: h.target.value })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "處室" }),
                    /* @__PURE__ */ a(
                      "select",
                      {
                        className: "ltps-ah-select",
                        value: k.dept,
                        onChange: (h) => z((f) => f && { ...f, dept: h.target.value }),
                        children: q.map((h) => /* @__PURE__ */ a("option", { value: h, children: h }, h))
                      }
                    )
                  ] }),
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "職稱（選填）" }),
                    /* @__PURE__ */ a(
                      "input",
                      {
                        className: "ltps-ah-input",
                        value: k.jobTitle,
                        onChange: (h) => z((f) => f && { ...f, jobTitle: h.target.value })
                      }
                    )
                  ] }),
                  n === "app" && c && /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "本系統角色" }),
                    /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: c.roles.map((h) => /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: `ltps-ah-chip${k.role === h.key ? " is-active" : ""}`,
                        onClick: () => z((f) => f && { ...f, role: h.key }),
                        children: h.label
                      },
                      h.key
                    )) })
                  ] })
                ] }),
                n === "app" && ($e == null ? void 0 : $e.supportsModules) && /* @__PURE__ */ s("div", { children: [
                  /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "負責模組" }),
                  Ee(
                    c,
                    k.modules,
                    (h) => {
                      Be(h), z(
                        (f) => f && {
                          ...f,
                          modules: f.modules.includes(h) ? f.modules.filter((O) => O !== h) : [...f.modules, h]
                        }
                      );
                    },
                    hl
                  )
                ] }),
                /* @__PURE__ */ s("div", { className: "ltps-ah-actions", style: { justifyContent: "flex-end" }, children: [
                  /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-sm",
                      onClick: () => {
                        Ae(null), z(null);
                      },
                      children: "取消"
                    }
                  ),
                  /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-primary ltps-ah-btn-sm",
                      disabled: r,
                      onClick: () => void yl(),
                      children: r ? "儲存中…" : "儲存變更"
                    }
                  )
                ] })
              ] })
            ]
          },
          l.uid
        );
      })
    ] }, e)),
    ml && /* @__PURE__ */ a("div", { className: "ltps-ah-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": "新增帳號", children: /* @__PURE__ */ s("div", { className: "ltps-ah-modal", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-header", children: [
        /* @__PURE__ */ s("strong", { style: { fontSize: 15 }, children: [
          "新增帳號（",
          (c == null ? void 0 : c.shortName) || u,
          "）"
        ] }),
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => be(!1), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", children: [
        /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-info", children: [
          "若此 Email 已存在於全校帳號名單中，系統會自動為其開通「",
          (c == null ? void 0 : c.name) || u,
          "」權限，無需重複建立。"
        ] }),
        /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "姓名" }),
            /* @__PURE__ */ a(
              "input",
              {
                "aria-label": "姓名",
                className: "ltps-ah-input",
                placeholder: "例如：王小明",
                value: y.name,
                onChange: (e) => V((t) => ({ ...t, name: e.target.value }))
              }
            )
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "帳號（Google 登入）" }),
            /* @__PURE__ */ s("div", { className: "ltps-ah-email-row", children: [
              /* @__PURE__ */ a(
                "input",
                {
                  "aria-label": "帳號名稱",
                  className: "ltps-ah-input",
                  placeholder: y.emailDomain === Fe ? "完整 Email" : "帳號名稱",
                  value: y.emailLocal,
                  onChange: (e) => V((t) => ({ ...t, emailLocal: e.target.value }))
                }
              ),
              /* @__PURE__ */ s(
                "select",
                {
                  "aria-label": "網域",
                  className: "ltps-ah-select",
                  style: { width: 155, flex: "none" },
                  value: y.emailDomain,
                  onChange: (e) => V((t) => ({ ...t, emailDomain: e.target.value })),
                  children: [
                    je.map((e) => /* @__PURE__ */ s("option", { value: e, children: [
                      "@",
                      e
                    ] }, e)),
                    /* @__PURE__ */ a("option", { value: Fe, children: "自行輸入" })
                  ]
                }
              )
            ] }),
            y.emailLocal.trim() && /* @__PURE__ */ s("div", { style: { fontSize: 11.5, color: "var(--ltps-ah-ink-muted)", marginTop: 4 }, children: [
              "將使用帳號：",
              rl(y.emailLocal, y.emailDomain)
            ] })
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "處室" }),
            /* @__PURE__ */ a(
              "select",
              {
                "aria-label": "處室",
                className: "ltps-ah-select",
                value: y.dept,
                onChange: (e) => V((t) => ({ ...t, dept: e.target.value })),
                children: q.map((e) => /* @__PURE__ */ a("option", { value: e, children: e }, e))
              }
            )
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "職稱（選填）" }),
            /* @__PURE__ */ a(
              "input",
              {
                "aria-label": "職稱",
                className: "ltps-ah-input",
                placeholder: "例如：教學組長",
                value: y.jobTitle,
                onChange: (e) => V((t) => ({ ...t, jobTitle: e.target.value }))
              }
            )
          ] })
        ] }),
        c && /* @__PURE__ */ s("div", { style: { marginBottom: 12 }, children: [
          /* @__PURE__ */ s("label", { className: "ltps-ah-label", children: [
            "系統角色（",
            c.shortName,
            "）"
          ] }),
          /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: c.roles.map((e) => /* @__PURE__ */ a(
            "button",
            {
              type: "button",
              className: `ltps-ah-chip${y.role === e.key ? " is-active" : ""}`,
              onClick: () => V((t) => ({ ...t, role: e.key })),
              children: e.label
            },
            e.key
          )) })
        ] }),
        (Te == null ? void 0 : Te.supportsModules) && /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "負責模組" }),
          Ee(
            c,
            y.modules,
            (e) => {
              _e(e), V((t) => ({
                ...t,
                modules: t.modules.includes(e) ? t.modules.filter((l) => l !== e) : [...t.modules, e]
              }));
            },
            bl
          )
        ] }),
        We && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
          "⚠ ",
          We
        ] })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn", onClick: () => be(!1), children: "取消" }),
        /* @__PURE__ */ a(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-primary",
            disabled: He,
            onClick: () => void fl(),
            children: He ? "處理中…" : "確認建立"
          }
        )
      ] })
    ] }) }),
    A && /* @__PURE__ */ a("div", { className: "ltps-ah-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": "指派系統權限", children: /* @__PURE__ */ s("div", { className: "ltps-ah-modal", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-header", children: [
        /* @__PURE__ */ s("strong", { style: { fontSize: 15 }, children: [
          "指派系統權限：",
          A.name,
          "（",
          A.email,
          "）"
        ] }),
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => ie(null), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", children: [
        /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "選擇系統" }),
            /* @__PURE__ */ a(
              "select",
              {
                className: "ltps-ah-select",
                value: X,
                onChange: (e) => kl(e.target.value),
                children: M.map((e) => /* @__PURE__ */ s("option", { value: e.id, children: [
                  e.name,
                  "（",
                  e.id,
                  "）"
                ] }, e.id))
              }
            )
          ] }),
          Z && /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "角色" }),
            /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: Z.roles.map((e) => /* @__PURE__ */ a(
              "button",
              {
                type: "button",
                className: `ltps-ah-chip${Se === e.key ? " is-active" : ""}`,
                onClick: () => ke(e.key),
                children: e.label
              },
              e.key
            )) })
          ] })
        ] }),
        (Me == null ? void 0 : Me.supportsModules) && /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "負責模組" }),
          Ee(
            Z,
            Oe,
            (e) => {
              Le(e), Ce(
                (t) => t.includes(e) ? t.filter((l) => l !== e) : [...t, e]
              );
            },
            vl
          )
        ] }),
        ((Ze = (Ye = A.apps) == null ? void 0 : Ye[X]) == null ? void 0 : Ze.status) === "active" && /* @__PURE__ */ a("div", { style: { marginTop: 12 }, children: /* @__PURE__ */ s(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-danger ltps-ah-btn-sm",
            disabled: ye === A.uid,
            onClick: async () => {
              await Je(A.uid, X, "disabled"), ie(null);
            },
            children: [
              "停用此人在「",
              (Z == null ? void 0 : Z.shortName) || X,
              "」的權限"
            ]
          }
        ) })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn", onClick: () => ie(null), children: "取消" }),
        /* @__PURE__ */ a(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-primary",
            disabled: ye === A.uid,
            onClick: () => void Cl(),
            children: "儲存權限"
          }
        )
      ] })
    ] }) })
  ] });
}
export {
  st as L,
  tt as a,
  at as u
};
