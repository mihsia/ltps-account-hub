import { jsx as a, jsxs as s, Fragment as cl } from "react/jsx-runtime";
import { createContext as je, useMemo as x, useState as u, useReducer as Pe, useCallback as Z, useEffect as ie, useContext as Fe, useRef as De } from "react";
import { onAuthStateChanged as xe, GoogleAuthProvider as ee, signInWithPopup as Ge, signOut as te, linkWithCredential as Be, signInWithEmailAndPassword as _e } from "firebase/auth";
import { onSnapshot as He, doc as Ie } from "firebase/firestore";
import { e as re, r as Re, k as We, h as Oe, s as ze, G as Ve, m as ae, d as Xe, j as qe, D as dl, V as z, E as $l, c as Je, p as Qe } from "./importXlsx-BGXHLc11.js";
const oe = je(null);
function et({
  auth: n,
  functions: d,
  accountsDb: k = null,
  appId: q = null,
  isConfigured: J = !!(n && d),
  children: pl
}) {
  const P = x(
    () => d ? re(d) : null,
    [d]
  ), [g, H] = u(() => ({
    user: null,
    account: null,
    appConfig: null,
    claims: null,
    profileState: J ? "loading" : "signed-out",
    loading: J
  })), [p, T] = Pe(Re, We), G = Z(
    async (b, h = !1) => {
      if (P)
        try {
          h && await b.getIdToken(!0);
          const y = await P.getMyAccess(q);
          y.claimsSynced && await b.getIdToken(!0);
          const C = await b.getIdTokenResult();
          H({
            user: b,
            account: y.exists ? y.account : null,
            appConfig: y.appConfig || null,
            claims: C.claims || null,
            profileState: y.exists ? "ready" : "missing",
            loading: !1
          });
        } catch {
          H({
            user: b,
            account: null,
            appConfig: null,
            claims: null,
            profileState: "error",
            loading: !1
          });
        }
    },
    [P, q]
  );
  ie(() => {
    if (!J || !n || !P) {
      H({
        user: null,
        account: null,
        appConfig: null,
        claims: null,
        profileState: "signed-out",
        loading: !1
      });
      return;
    }
    let b = !1, h = null, y = null;
    const C = xe(
      n,
      (I) => {
        if (h == null || h(), h = null, y = null, !b) {
          if (!I) {
            H({
              user: null,
              account: null,
              appConfig: null,
              claims: null,
              profileState: "signed-out",
              loading: !1
            });
            return;
          }
          H((Q) => ({
            ...Q,
            user: I,
            profileState: "loading",
            loading: !0
          })), G(I, !1), k && (h = He(
            Ie(k, "accounts", I.uid),
            (Q) => {
              if (b || !Q.exists()) return;
              const hl = Q.data(), al = typeof hl.claimsVersion == "number" ? hl.claimsVersion : 1;
              y !== null && al !== y && G(I, !0), y = al;
            },
            () => {
            }
          ));
        }
      },
      () => {
        b || H({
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
      b = !0, h == null || h(), C();
    };
  }, [J, n, P, k, G]);
  const F = x(
    () => Oe({
      profileState: g.profileState,
      account: g.account,
      appId: q,
      appConfig: g.appConfig
    }),
    [g.profileState, g.account, q, g.appConfig]
  ), K = Z(async () => {
    if (!(!n || p.pendingCredential)) {
      T({ type: "set-error", error: null });
      try {
        const b = new ee();
        b.setCustomParameters({ prompt: "select_account" }), await ze({
          auth: n,
          provider: b,
          signInWithPopup: Ge,
          credentialFromError: ee.credentialFromError
        }), T({ type: "google-login-succeeded" });
      } catch (b) {
        if (b instanceof Ve)
          T({ type: "link-required", credential: b.credential, email: b.email });
        else {
          const h = b;
          T({ type: "set-error", error: ae(h == null ? void 0 : h.code) });
        }
        throw b;
      }
    }
  }, [n, p.pendingCredential]), U = Z(
    async (b, h) => {
      if (n) {
        T({ type: "set-error", error: null });
        try {
          await Xe({
            auth: n,
            email: b,
            password: h,
            pendingCredential: p.pendingCredential,
            signInWithEmailAndPassword: _e,
            linkWithCredential: Be,
            signOut: te
          }), T({ type: "password-login-succeeded" });
        } catch (y) {
          const C = y;
          throw T({ type: "set-error", error: ae(C == null ? void 0 : C.code, { stage: C == null ? void 0 : C.stage }) }), y;
        }
      }
    },
    [n, p.pendingCredential]
  ), ll = Z(() => {
    T({ type: "cancel-link" });
  }, []), el = Z(async () => {
    T({ type: "logout" }), n && await te(n);
  }, [n]), tl = Z(async () => {
    g.user && await G(g.user, !0);
  }, [g.user, G]), $ = x(
    () => ({
      user: g.user,
      account: g.account,
      appConfig: g.appConfig,
      claims: g.claims,
      access: F,
      accessDeniedReason: F.reason,
      loading: g.loading,
      error: p.error,
      isSuperAdmin: F.isSuperAdmin,
      isAppAdmin: F.isAppAdmin,
      pendingGoogleEmail: p.pendingEmail,
      hasModule: (b) => qe(F, b),
      loginWithGoogle: K,
      loginWithPassword: U,
      cancelGoogleLink: ll,
      logout: el,
      refreshAccess: tl,
      client: P
    }),
    [
      g.user,
      g.account,
      g.appConfig,
      g.claims,
      g.loading,
      F,
      p.error,
      p.pendingEmail,
      K,
      U,
      ll,
      el,
      tl,
      P
    ]
  );
  return /* @__PURE__ */ a(oe.Provider, { value: $, children: pl });
}
function tt() {
  const n = Fe(oe);
  if (!n) throw new Error("useLtpsAuth must be used within LtpsAuthProvider");
  return n;
}
const jl = "__custom__", se = 4;
function ne(n, d) {
  const k = n.trim();
  return d === jl ? k.toLowerCase() : `${k}@${d}`.toLowerCase();
}
function ul(n) {
  if (!n || n.roles.length === 0) return "user";
  const d = n.roles.find((k) => !k.isAdmin);
  return (d == null ? void 0 : d.key) || n.roles[0].key;
}
function V(n, d) {
  return (n == null ? void 0 : n.roles.find((k) => k.key === d)) || null;
}
function X(n, d) {
  return n && typeof n == "object" && "message" in n && typeof n.message == "string" ? n.message : d;
}
function at({
  mode: n = "app",
  appId: d = "finance",
  functions: k = null,
  client: q = null,
  currentUid: J = null,
  hubUrl: pl,
  xlsxModule: P,
  title: g,
  subtitle: H
}) {
  var Jl, Ql;
  const p = x(
    () => q || (k ? re(k) : null),
    [q, k]
  ), [T, G] = u(!0), [F, K] = u(null), [U, ll] = u(!1), [el, tl] = u(n === "hub"), [$, b] = u([]), [h, y] = u(d), [C, I] = u(dl[d] || null), [Q, hl] = u([]), [al, ce] = u([]), [vl, de] = u(""), [sl, Pl] = u("ALL"), [nl, ue] = u("all"), [Fl, E] = u(null), [Dl, L] = u(null), [Nl, D] = u(null), [ml, fl] = u(null), [w, R] = u(null), [pe, xl] = u(null), [he, bl] = u(!1), [f, W] = u(() => ({
    name: "",
    emailLocal: "",
    emailDomain: $l[0],
    dept: z[0],
    jobTitle: "",
    role: ul(dl[d] || null),
    modules: []
  })), [me, Gl] = u(null), [Bl, _l] = u(!1), [Hl, Al] = u(null), [A, il] = u(null), [O, Il] = u(d), [yl, Sl] = u("editor"), [Rl, wl] = u([]), [be, kl] = u(null), Wl = De(null), [S, rl] = u(null), B = Z(async () => {
    if (!p) {
      G(!1), K("尚未連接校級帳號管理服務。");
      return;
    }
    G(!0), K(null);
    try {
      if (n === "hub") {
        const l = await p.listHubAccounts();
        ll(l.canManage), tl(!0), b(l.apps), ce(l.accounts);
        const t = l.apps.find((e) => e.id === h) || l.apps[0] || null;
        t && (I(t), y(t.id));
      } else {
        const l = await p.listAppAccounts(d);
        ll(l.canManage), tl(l.isSuperAdmin), I(l.appConfig), hl(l.accounts);
      }
    } catch (l) {
      K(X(l, "無法載入帳號資料，請確認您的存取權限或稍後再試。"));
    } finally {
      G(!1);
    }
  }, [p, n, d, h]);
  ie(() => {
    B();
  }, [B]);
  const o = x(() => n === "hub" ? $.find((l) => l.id === h) || C || dl[h] || null : C || dl[d] || null, [n, $, h, C, d]), j = x(() => n === "hub" ? al.map((l) => {
    var t;
    return {
      ...l,
      appAccess: ((t = l.apps) == null ? void 0 : t[h]) || null,
      allApps: l.apps || {}
    };
  }) : Q.map((l) => ({
    ...l,
    allApps: l.appAccess ? { [d]: l.appAccess } : {}
  })), [n, al, Q, h, d]), gl = x(() => {
    const l = j.length;
    if (n === "hub") {
      const r = j.filter((M) => M.globalStatus === "active").length, c = j.filter((M) => M.isSuperAdmin && M.globalStatus === "active").length, v = j.filter((M) => M.globalStatus === "disabled").length;
      return { total: l, active: r, admins: c, disabled: v };
    }
    const t = j.filter((r) => {
      var c;
      return r.globalStatus === "active" && ((c = r.appAccess) == null ? void 0 : c.status) === "active";
    }).length, e = j.filter((r) => {
      var v;
      if (r.globalStatus !== "active" || ((v = r.appAccess) == null ? void 0 : v.status) !== "active") return !1;
      const c = V(o, r.appAccess.role);
      return !!(c != null && c.isAdmin || r.isSuperAdmin);
    }).length, i = l - t;
    return { total: l, active: t, admins: e, disabled: i };
  }, [j, n, o]), Ol = x(() => {
    const l = vl.trim().toLowerCase();
    return j.filter((t) => {
      var r, c, v;
      if (sl !== "ALL" && (t.dept || "其他") !== sl) return !1;
      const e = n === "hub" ? t.globalStatus === "active" : t.globalStatus === "active" && ((r = t.appAccess) == null ? void 0 : r.status) === "active", i = n === "hub" ? t.isSuperAdmin : !!((v = V(o, (c = t.appAccess) == null ? void 0 : c.role)) != null && v.isAdmin || t.isSuperAdmin);
      return nl === "active" && !e || nl === "disabled" && e || nl === "admin" && (!e || !i) ? !1 : l ? t.name.toLowerCase().includes(l) || t.email.toLowerCase().includes(l) || (t.dept || "").toLowerCase().includes(l) || (t.jobTitle || "").toLowerCase().includes(l) : !0;
    });
  }, [j, vl, sl, nl, n, o]), zl = x(() => {
    const l = /* @__PURE__ */ new Map();
    z.forEach((e, i) => l.set(e, i));
    const t = /* @__PURE__ */ new Map();
    return Ol.forEach((e) => {
      const i = e.dept || "其他", r = t.get(i) || [];
      r.push(e), t.set(i, r);
    }), Array.from(t.entries()).sort(([e], [i]) => {
      const r = l.has(e) ? l.get(e) : 99, c = l.has(i) ? l.get(i) : 99;
      return r !== c ? r - c : e.localeCompare(i, "zh-Hant");
    }).map(([e, i]) => ({ dept: e, items: i }));
  }, [Ol]), Vl = x(() => {
    const l = /* @__PURE__ */ new Set();
    return j.forEach((t) => l.add(t.dept || "其他")), z.filter((t) => l.has(t));
  }, [j]), ge = () => {
    Al(null), Gl(null), W({
      name: "",
      emailLocal: "",
      emailDomain: $l[0],
      dept: z[0],
      jobTitle: "",
      role: ul(o),
      modules: []
    }), bl(!0);
  }, ve = async () => {
    if (!p) return;
    _l(!0), Al(null), L(null);
    const l = ne(f.emailLocal, f.emailDomain);
    try {
      const t = n === "app" ? d : h, e = await p.createAccount({
        appId: t,
        name: f.name,
        email: l,
        dept: f.dept,
        jobTitle: f.jobTitle,
        role: f.role,
        modules: f.modules
      });
      bl(!1), L(
        e.attachedExisting ? `已為既有校內帳號（${l}）開通「${(o == null ? void 0 : o.shortName) || t}」權限。` : `帳號 ${l} 已建立，現在可使用 Google 帳號登入系統。`
      ), await B();
    } catch (t) {
      Al(X(t, "新增帳號失敗，請檢查欄位後再試。"));
    } finally {
      _l(!1);
    }
  }, Ne = (l) => {
    var t, e;
    E(null), L(null), fl(l.uid), xl(null), R({
      name: l.name,
      dept: l.dept || z[0],
      jobTitle: l.jobTitle || "",
      role: ((t = l.appAccess) == null ? void 0 : t.role) || ul(o),
      modules: [...((e = l.appAccess) == null ? void 0 : e.modules) || []]
    });
  }, fe = async () => {
    if (!(!p || !ml || !w)) {
      D(ml), E(null), L(null);
      try {
        await p.updateAccount({
          uid: ml,
          appId: n === "app" ? d : null,
          name: w.name,
          dept: w.dept,
          jobTitle: w.jobTitle,
          ...n === "app" ? { role: w.role, modules: w.modules } : {}
        }), fl(null), R(null), L("帳號資料與權限已更新。"), await B();
      } catch (l) {
        E(X(l, "更新失敗，請稍後再試。"));
      } finally {
        D(null);
      }
    }
  }, Xl = async (l, t, e) => {
    if (p) {
      D(l), E(null), L(null);
      try {
        await p.setAppStatus({ uid: l, appId: t, status: e }), L(e === "disabled" ? "已停用該帳號在本系統的權限（不影響其他校務系統）。" : "已重新啟用該帳號在本系統的權限。"), await B();
      } catch (i) {
        E(X(i, "狀態更新失敗。"));
      } finally {
        D(null);
      }
    }
  }, Ae = async (l, t) => {
    if (p) {
      D(l), E(null), L(null);
      try {
        await p.setGlobalStatus({ uid: l, status: t }), L(t === "disabled" ? "已執行全校停用並撤銷登入工作階段。" : "已重新啟用全校帳號。"), await B();
      } catch (e) {
        E(X(e, "全校狀態更新失敗。"));
      } finally {
        D(null);
      }
    }
  }, ye = async (l, t) => {
    if (p) {
      D(l), E(null), L(null);
      try {
        await p.setSuperAdmin({ uid: l, isSuperAdmin: t }), L(t ? "已授予校級超級管理員身分。" : "已移除校級超級管理員身分。"), await B();
      } catch (e) {
        E(X(e, "校級超管設定失敗。"));
      } finally {
        D(null);
      }
    }
  }, Se = (l, t) => {
    var r;
    const e = $.find((c) => c.id === h) || $[0];
    if (!e) return;
    const i = (r = l.apps) == null ? void 0 : r[e.id];
    il(l), Il(e.id), Sl((i == null ? void 0 : i.role) || ul(e)), wl([...(i == null ? void 0 : i.modules) || []]), kl(null);
  }, we = (l) => {
    var i;
    Il(l);
    const t = $.find((r) => r.id === l) || null, e = (i = A == null ? void 0 : A.apps) == null ? void 0 : i[l];
    Sl((e == null ? void 0 : e.role) || ul(t)), wl([...(e == null ? void 0 : e.modules) || []]), kl(null);
  }, ke = async () => {
    var l, t;
    if (!(!p || !A)) {
      D(A.uid), E(null), L(null);
      try {
        await p.updateAccount({
          uid: A.uid,
          appId: O,
          name: A.name,
          dept: A.dept || z[0],
          jobTitle: A.jobTitle || "",
          role: yl,
          modules: Rl
        }), ((t = (l = A.apps) == null ? void 0 : l[O]) == null ? void 0 : t.status) === "disabled" && await p.setAppStatus({
          uid: A.uid,
          appId: O,
          status: "active"
        }), il(null), L("已更新該帳號的系統權限並同步憑證。"), await B();
      } catch (e) {
        E(X(e, "儲存系統權限失敗。"));
      } finally {
        D(null);
      }
    }
  }, ql = async () => {
    if (P) return P;
    const l = await import("xlsx");
    return l.default || l;
  }, Ce = async () => {
    if (o)
      try {
        const l = await ql(), t = Je(o, l);
        l.writeFile(t, `${o.shortName || o.id}-帳號匯入範本.xlsx`);
      } catch {
        E("無法載入 Excel 匯出套件（xlsx），請確認已安裝相依套件。");
      }
  }, Le = async (l) => {
    var e;
    const t = (e = l.target.files) == null ? void 0 : e[0];
    if (l.target.value = "", !(!t || !p)) {
      rl({ status: "parsing" }), E(null), L(null);
      try {
        const i = await ql(), r = await t.arrayBuffer(), c = i.read(r, { type: "array" }), v = Qe(c, i);
        if (v.error) {
          rl({ status: "error", error: v.error });
          return;
        }
        rl({ status: "uploading" });
        const M = n === "app" ? d : h, ol = await p.importAccounts({ appId: M, rows: v.rows });
        rl({ status: "done", results: ol.results }), await B();
      } catch (i) {
        rl({ status: "error", error: X(i, "匯入失敗，請確認檔案格式後再試。") });
      }
    }
  }, Ee = (l, t) => {
    if (!t || t.length === 0) return null;
    const e = t.map((c) => {
      var v;
      return ((v = l == null ? void 0 : l.modules.find((M) => M.key === c)) == null ? void 0 : v.label) || c;
    }), i = e.slice(0, se), r = e.slice(se);
    return /* @__PURE__ */ s(cl, { children: [
      i.map((c) => /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-accent", children: c }, c)),
      r.length > 0 && /* @__PURE__ */ s("span", { className: "ltps-ah-badge ltps-ah-badge-neutral", title: r.join("、"), children: [
        "+",
        r.length
      ] })
    ] });
  }, Cl = (l, t, e, i) => {
    if (!l || l.modules.length === 0) return null;
    const r = l.modules.find((c) => c.key === i);
    return /* @__PURE__ */ s("div", { className: "ltps-ah-module-grid", children: [
      /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: l.modules.map((c) => {
        const v = t.includes(c.key);
        return /* @__PURE__ */ a(
          "button",
          {
            type: "button",
            className: `ltps-ah-chip${v ? " is-active" : ""}`,
            onClick: () => e(c.key),
            children: c.label
          },
          c.key
        );
      }) }),
      /* @__PURE__ */ a("div", { className: "ltps-ah-module-desc", children: r ? /* @__PURE__ */ s(cl, { children: [
        /* @__PURE__ */ a("div", { style: { fontWeight: 700, color: "var(--ltps-ah-ink)", marginBottom: 2 }, children: r.label }),
        /* @__PURE__ */ a("div", { children: r.desc || "此模組無額外說明" })
      ] }) : "點選左側模組即可勾選並查看功能說明" })
    ] });
  }, Me = g || (n === "hub" ? "全校教職員帳號與權限管理" : `${(o == null ? void 0 : o.shortName) || d} 帳號管理`), Te = H || (n === "hub" ? "統一管理全校教職員主檔、跨系統權限指派、校級超管與離職全校停權。" : "由全校統一帳號中心提供；本頁異動僅影響本系統權限，不影響教職員在其他校務系統的登入。"), Y = $.find((l) => l.id === O) || null, Ll = V(Y, yl), El = V(o, f.role), Ml = V(o, w == null ? void 0 : w.role);
  return /* @__PURE__ */ s("div", { className: "ltps-ah-root", children: [
    /* @__PURE__ */ s("div", { className: "ltps-ah-header", children: [
      /* @__PURE__ */ s("div", { children: [
        /* @__PURE__ */ a("h2", { className: "ltps-ah-title", children: Me }),
        /* @__PURE__ */ a("p", { className: "ltps-ah-subtitle", children: Te })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-actions", children: [
        U && /* @__PURE__ */ s(cl, { children: [
          /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-primary", onClick: ge, children: "＋ 新增帳號" }),
          /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn", onClick: () => void Ce(), children: "下載範例檔" }),
          /* @__PURE__ */ a(
            "button",
            {
              type: "button",
              className: "ltps-ah-btn",
              onClick: () => {
                var l;
                return (l = Wl.current) == null ? void 0 : l.click();
              },
              disabled: (S == null ? void 0 : S.status) === "parsing" || (S == null ? void 0 : S.status) === "uploading",
              children: "匯入 Excel"
            }
          ),
          /* @__PURE__ */ a(
            "input",
            {
              ref: Wl,
              type: "file",
              accept: ".xlsx,.xls",
              style: { display: "none" },
              onChange: (l) => void Le(l)
            }
          )
        ] }),
        n === "app" && el && pl && /* @__PURE__ */ a("a", { className: "ltps-ah-btn", href: pl, target: "_blank", rel: "noreferrer", children: "開啟全校帳號管理後台 ↗" })
      ] })
    ] }),
    !U && !T && !F && /* @__PURE__ */ a("div", { className: "ltps-ah-banner ltps-ah-banner-info", children: "目前為唯讀檢視模式；新增、編輯或停用帳號需具備本系統管理者或校級超級管理員身分。" }),
    F && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
      "⚠ ",
      F
    ] }),
    Fl && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
      "⚠ ",
      Fl
    ] }),
    Dl && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-ok", children: [
      "✓ ",
      Dl
    ] }),
    S && /* @__PURE__ */ s("div", { className: `ltps-ah-banner ${S.status === "error" ? "ltps-ah-banner-error" : "ltps-ah-banner-info"}`, children: [
      S.status === "parsing" && "正在解析 Excel 檔案…",
      S.status === "uploading" && "正在批次建立與同步權限，請稍候…",
      S.status === "error" && `⚠ 匯入失敗：${S.error}`,
      S.status === "done" && (() => {
        const l = S.results.filter((i) => i.ok).length, t = S.results.filter((i) => i.ok && i.attachedExisting).length, e = S.results.filter((i) => !i.ok);
        return /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ s("strong", { children: [
            "批次匯入完成：成功 ",
            l,
            " 筆（其中 ",
            t,
            " 筆直接開通既有校內帳號），失敗 ",
            e.length,
            " 筆。"
          ] }),
          e.length > 0 && /* @__PURE__ */ a("ul", { style: { margin: "6px 0 0 18px", padding: 0 }, children: e.map((i) => /* @__PURE__ */ s("li", { children: [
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
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", children: gl.total })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: "啟用中" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-accent)" }, children: gl.active })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: n === "hub" ? "校級超級管理員" : "管理者" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-purple)" }, children: gl.admins })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-stat-card", children: [
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-label", children: "已停用" }),
        /* @__PURE__ */ a("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-danger)" }, children: gl.disabled })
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
          value: vl,
          onChange: (l) => de(l.target.value)
        }
      ),
      n === "hub" && $.length > 0 && /* @__PURE__ */ a(
        "select",
        {
          "aria-label": "預設新增與匯入目標系統",
          className: "ltps-ah-select",
          style: { width: 190 },
          value: h,
          onChange: (l) => y(l.target.value),
          children: $.map((l) => /* @__PURE__ */ s("option", { value: l.id, children: [
            "匯入／新增目標：",
            l.shortName
          ] }, l.id))
        }
      ),
      /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: [
        ["all", "全部"],
        ["active", "啟用中"],
        ["admin", n === "hub" ? "校級超管" : "管理者"],
        ["disabled", "已停用"]
      ].map(([l, t]) => /* @__PURE__ */ a(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${nl === l ? " is-active" : ""}`,
          onClick: () => ue(l),
          children: t
        },
        l
      )) })
    ] }),
    Vl.length > 1 && /* @__PURE__ */ s("div", { className: "ltps-ah-filter-group", style: { marginBottom: 14 }, children: [
      /* @__PURE__ */ a(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${sl === "ALL" ? " is-active" : ""}`,
          onClick: () => Pl("ALL"),
          children: "全部處室"
        }
      ),
      Vl.map((l) => /* @__PURE__ */ a(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${sl === l ? " is-active" : ""}`,
          onClick: () => Pl(l),
          children: l
        },
        l
      ))
    ] }),
    T ? /* @__PURE__ */ a("div", { className: "ltps-ah-card ltps-ah-empty", children: "正在載入帳號資料…" }) : zl.length === 0 ? /* @__PURE__ */ a("div", { className: "ltps-ah-card ltps-ah-empty", children: "目前沒有符合條件的帳號資料。" }) : zl.map(({ dept: l, items: t }) => /* @__PURE__ */ s("div", { className: "ltps-ah-card", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-group-header", children: [
        /* @__PURE__ */ a("span", { children: l }),
        /* @__PURE__ */ s("span", { style: { fontWeight: 500, color: "var(--ltps-ah-ink-muted)" }, children: [
          t.length,
          " 人"
        ] })
      ] }),
      t.map((e) => {
        var Yl, Zl, Kl;
        const i = !!(J && e.uid === J), r = Nl === e.uid, c = ml === e.uid, v = e.globalStatus !== "active", M = n === "app" && ((Yl = e.appAccess) == null ? void 0 : Yl.status) !== "active", ol = !el && e.isSuperAdmin;
        return /* @__PURE__ */ s(
          "div",
          {
            className: `ltps-ah-row${v || M ? " is-disabled" : ""}`,
            children: [
              /* @__PURE__ */ s("div", { className: "ltps-ah-row-main", children: [
                /* @__PURE__ */ s("div", { className: "ltps-ah-person", children: [
                  /* @__PURE__ */ s("div", { className: "ltps-ah-person-name", children: [
                    /* @__PURE__ */ a("span", { children: e.name }),
                    e.jobTitle && /* @__PURE__ */ a("span", { style: { fontSize: 12, fontWeight: 500, color: "var(--ltps-ah-ink-muted)" }, children: e.jobTitle }),
                    e.isSuperAdmin && /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-super", children: "校級超管" }),
                    v && /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-danger", children: "全校停用" }),
                    !v && M && /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-warn", children: "本系統已停權" })
                  ] }),
                  /* @__PURE__ */ a("div", { className: "ltps-ah-person-email", children: e.email })
                ] }),
                /* @__PURE__ */ s("div", { className: "ltps-ah-badges", children: [
                  n === "app" && e.appAccess && /* @__PURE__ */ s(cl, { children: [
                    /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-neutral", children: ((Zl = V(o, e.appAccess.role)) == null ? void 0 : Zl.label) || e.appAccess.role }),
                    (Kl = V(o, e.appAccess.role)) != null && Kl.isAdmin ? /* @__PURE__ */ a("span", { className: "ltps-ah-badge ltps-ah-badge-accent", children: "全部模組" }) : Ee(o, e.appAccess.modules)
                  ] }),
                  n === "hub" && Object.entries(e.allApps).map(([m, N]) => {
                    var le;
                    const _ = $.find(($e) => $e.id === m) || dl[m] || null, Ul = ((le = V(_, N.role)) == null ? void 0 : le.label) || N.role, Tl = N.status === "active";
                    return /* @__PURE__ */ s(
                      "span",
                      {
                        className: `ltps-ah-badge ${Tl ? "ltps-ah-badge-accent" : "ltps-ah-badge-neutral"}`,
                        title: `${(_ == null ? void 0 : _.name) || m}：${Ul}（${Tl ? "啟用" : "停權"}）`,
                        children: [
                          (_ == null ? void 0 : _.shortName) || m,
                          " · ",
                          Ul,
                          Tl ? "" : " (停)"
                        ]
                      },
                      m
                    );
                  })
                ] }),
                U && !c && /* @__PURE__ */ s("div", { className: "ltps-ah-row-actions", children: [
                  /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-sm",
                      disabled: r || ol,
                      title: ol ? "系統管理者無法修改校級超級管理員" : "編輯資料與權限",
                      onClick: () => Ne(e),
                      children: "編輯"
                    }
                  ),
                  n === "app" && e.appAccess && !v && /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: `ltps-ah-btn ltps-ah-btn-sm${e.appAccess.status === "active" ? " ltps-ah-btn-danger" : ""}`,
                      disabled: r || ol || (i || e.isBootstrap) && e.appAccess.status === "active",
                      onClick: () => {
                        var m;
                        return void Xl(
                          e.uid,
                          d,
                          ((m = e.appAccess) == null ? void 0 : m.status) === "active" ? "disabled" : "active"
                        );
                      },
                      children: e.appAccess.status === "active" ? "停用本系統" : "啟用本系統"
                    }
                  ),
                  n === "hub" && /* @__PURE__ */ s(cl, { children: [
                    /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: "ltps-ah-btn ltps-ah-btn-sm",
                        disabled: r,
                        onClick: () => Se({ ...e, apps: e.allApps }),
                        children: "指派系統"
                      }
                    ),
                    /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: "ltps-ah-btn ltps-ah-btn-sm",
                        disabled: r || e.isBootstrap || i && e.isSuperAdmin,
                        onClick: () => void ye(e.uid, !e.isSuperAdmin),
                        children: e.isSuperAdmin ? "取消超管" : "設為超管"
                      }
                    ),
                    /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: `ltps-ah-btn ltps-ah-btn-sm${e.globalStatus === "active" ? " ltps-ah-btn-danger" : ""}`,
                        disabled: r || e.isBootstrap || i && e.globalStatus === "active",
                        onClick: () => void Ae(
                          e.uid,
                          e.globalStatus === "active" ? "disabled" : "active"
                        ),
                        children: e.globalStatus === "active" ? "全校停用" : "恢復啟用"
                      }
                    )
                  ] })
                ] })
              ] }),
              c && w && /* @__PURE__ */ s("div", { className: "ltps-ah-editor", children: [
                /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "姓名" }),
                    /* @__PURE__ */ a(
                      "input",
                      {
                        className: "ltps-ah-input",
                        value: w.name,
                        onChange: (m) => R((N) => N && { ...N, name: m.target.value })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "處室" }),
                    /* @__PURE__ */ a(
                      "select",
                      {
                        className: "ltps-ah-select",
                        value: w.dept,
                        onChange: (m) => R((N) => N && { ...N, dept: m.target.value }),
                        children: z.map((m) => /* @__PURE__ */ a("option", { value: m, children: m }, m))
                      }
                    )
                  ] }),
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "職稱（選填）" }),
                    /* @__PURE__ */ a(
                      "input",
                      {
                        className: "ltps-ah-input",
                        value: w.jobTitle,
                        onChange: (m) => R((N) => N && { ...N, jobTitle: m.target.value })
                      }
                    )
                  ] }),
                  n === "app" && o && /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "本系統角色" }),
                    /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: o.roles.map((m) => /* @__PURE__ */ a(
                      "button",
                      {
                        type: "button",
                        className: `ltps-ah-chip${w.role === m.key ? " is-active" : ""}`,
                        onClick: () => R((N) => N && { ...N, role: m.key }),
                        children: m.label
                      },
                      m.key
                    )) })
                  ] })
                ] }),
                n === "app" && (Ml == null ? void 0 : Ml.supportsModules) && /* @__PURE__ */ s("div", { children: [
                  /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "負責模組" }),
                  Cl(
                    o,
                    w.modules,
                    (m) => {
                      xl(m), R(
                        (N) => N && {
                          ...N,
                          modules: N.modules.includes(m) ? N.modules.filter((_) => _ !== m) : [...N.modules, m]
                        }
                      );
                    },
                    pe
                  )
                ] }),
                /* @__PURE__ */ s("div", { className: "ltps-ah-actions", style: { justifyContent: "flex-end" }, children: [
                  /* @__PURE__ */ a(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-sm",
                      onClick: () => {
                        fl(null), R(null);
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
                      onClick: () => void fe(),
                      children: r ? "儲存中…" : "儲存變更"
                    }
                  )
                ] })
              ] })
            ]
          },
          e.uid
        );
      })
    ] }, l)),
    he && /* @__PURE__ */ a("div", { className: "ltps-ah-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": "新增帳號", children: /* @__PURE__ */ s("div", { className: "ltps-ah-modal", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-header", children: [
        /* @__PURE__ */ s("strong", { style: { fontSize: 15 }, children: [
          "新增帳號（",
          (o == null ? void 0 : o.shortName) || d,
          "）"
        ] }),
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => bl(!1), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", children: [
        /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-info", children: [
          "若此 Email 已存在於全校帳號名單中，系統會自動為其開通「",
          (o == null ? void 0 : o.name) || d,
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
                value: f.name,
                onChange: (l) => W((t) => ({ ...t, name: l.target.value }))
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
                  placeholder: f.emailDomain === jl ? "完整 Email" : "帳號名稱",
                  value: f.emailLocal,
                  onChange: (l) => W((t) => ({ ...t, emailLocal: l.target.value }))
                }
              ),
              /* @__PURE__ */ s(
                "select",
                {
                  "aria-label": "網域",
                  className: "ltps-ah-select",
                  style: { width: 155, flex: "none" },
                  value: f.emailDomain,
                  onChange: (l) => W((t) => ({ ...t, emailDomain: l.target.value })),
                  children: [
                    $l.map((l) => /* @__PURE__ */ s("option", { value: l, children: [
                      "@",
                      l
                    ] }, l)),
                    /* @__PURE__ */ a("option", { value: jl, children: "自行輸入" })
                  ]
                }
              )
            ] }),
            f.emailLocal.trim() && /* @__PURE__ */ s("div", { style: { fontSize: 11.5, color: "var(--ltps-ah-ink-muted)", marginTop: 4 }, children: [
              "將使用帳號：",
              ne(f.emailLocal, f.emailDomain)
            ] })
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "處室" }),
            /* @__PURE__ */ a(
              "select",
              {
                "aria-label": "處室",
                className: "ltps-ah-select",
                value: f.dept,
                onChange: (l) => W((t) => ({ ...t, dept: l.target.value })),
                children: z.map((l) => /* @__PURE__ */ a("option", { value: l, children: l }, l))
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
                value: f.jobTitle,
                onChange: (l) => W((t) => ({ ...t, jobTitle: l.target.value }))
              }
            )
          ] })
        ] }),
        o && /* @__PURE__ */ s("div", { style: { marginBottom: 12 }, children: [
          /* @__PURE__ */ s("label", { className: "ltps-ah-label", children: [
            "系統角色（",
            o.shortName,
            "）"
          ] }),
          /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: o.roles.map((l) => /* @__PURE__ */ a(
            "button",
            {
              type: "button",
              className: `ltps-ah-chip${f.role === l.key ? " is-active" : ""}`,
              onClick: () => W((t) => ({ ...t, role: l.key })),
              children: l.label
            },
            l.key
          )) })
        ] }),
        (El == null ? void 0 : El.supportsModules) && /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "負責模組" }),
          Cl(
            o,
            f.modules,
            (l) => {
              Gl(l), W((t) => ({
                ...t,
                modules: t.modules.includes(l) ? t.modules.filter((e) => e !== l) : [...t.modules, l]
              }));
            },
            me
          )
        ] }),
        Hl && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
          "⚠ ",
          Hl
        ] })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn", onClick: () => bl(!1), children: "取消" }),
        /* @__PURE__ */ a(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-primary",
            disabled: Bl,
            onClick: () => void ve(),
            children: Bl ? "處理中…" : "確認建立"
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
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => il(null), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", children: [
        /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "選擇系統" }),
            /* @__PURE__ */ a(
              "select",
              {
                className: "ltps-ah-select",
                value: O,
                onChange: (l) => we(l.target.value),
                children: $.map((l) => /* @__PURE__ */ s("option", { value: l.id, children: [
                  l.name,
                  "（",
                  l.id,
                  "）"
                ] }, l.id))
              }
            )
          ] }),
          Y && /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "角色" }),
            /* @__PURE__ */ a("div", { className: "ltps-ah-filter-group", children: Y.roles.map((l) => /* @__PURE__ */ a(
              "button",
              {
                type: "button",
                className: `ltps-ah-chip${yl === l.key ? " is-active" : ""}`,
                onClick: () => Sl(l.key),
                children: l.label
              },
              l.key
            )) })
          ] })
        ] }),
        (Ll == null ? void 0 : Ll.supportsModules) && /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ a("label", { className: "ltps-ah-label", children: "負責模組" }),
          Cl(
            Y,
            Rl,
            (l) => {
              kl(l), wl(
                (t) => t.includes(l) ? t.filter((e) => e !== l) : [...t, l]
              );
            },
            be
          )
        ] }),
        ((Ql = (Jl = A.apps) == null ? void 0 : Jl[O]) == null ? void 0 : Ql.status) === "active" && /* @__PURE__ */ a("div", { style: { marginTop: 12 }, children: /* @__PURE__ */ s(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-danger ltps-ah-btn-sm",
            disabled: Nl === A.uid,
            onClick: async () => {
              await Xl(A.uid, O, "disabled"), il(null);
            },
            children: [
              "停用此人在「",
              (Y == null ? void 0 : Y.shortName) || O,
              "」的權限"
            ]
          }
        ) })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ a("button", { type: "button", className: "ltps-ah-btn", onClick: () => il(null), children: "取消" }),
        /* @__PURE__ */ a(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-primary",
            disabled: Nl === A.uid,
            onClick: () => void ke(),
            children: "儲存權限"
          }
        )
      ] })
    ] }) })
  ] });
}
export {
  at as L,
  et as a,
  tt as u
};
