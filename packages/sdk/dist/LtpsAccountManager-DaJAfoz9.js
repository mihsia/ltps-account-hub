import { jsx as t, jsxs as s, Fragment as ul } from "react/jsx-runtime";
import { createContext as He, useMemo as H, useState as p, useReducer as We, useCallback as K, useEffect as ve, useContext as ze, useRef as Ie } from "react";
import { signInWithCustomToken as Oe, signOut as kl, onAuthStateChanged as Ve, GoogleAuthProvider as de, signInWithPopup as Xe, linkWithCredential as qe, signInWithEmailAndPassword as Ue } from "firebase/auth";
import { onSnapshot as Je, doc as Qe } from "firebase/firestore";
import { f as fe, r as Ye, l as Ze, i as ue, n as Ke, G as lt, m as pe, e as et, k as tt, D as pl, V as U, E as Bl, s as he, d as at, p as st } from "./importXlsx-EeIAsU8b.js";
const Ne = He(null);
function ut({
  auth: n,
  functions: u,
  accountsDb: S = null,
  targetAppAuth: $ = null,
  appId: x = null,
  isConfigured: Y = !!(n && u),
  children: ml
}) {
  const j = H(
    () => u ? fe(u) : null,
    [u]
  ), [b, m] = p(() => ({
    user: null,
    account: null,
    appConfig: null,
    claims: null,
    profileState: Y ? "loading" : "signed-out",
    loading: Y
  })), [P, L] = We(Ye, Ze), W = K(
    async (o, N = !1) => {
      if (j)
        try {
          N && await o.getIdToken(!0);
          const g = await j.getMyAccess(x);
          g.claimsSynced && await o.getIdToken(!0);
          let C = null;
          if (g.exists && g.account && $ && x)
            if (ue({
              profileState: "ready",
              account: g.account,
              appId: x,
              appConfig: g.appConfig
            }).allowed) {
              const z = await j.issueAppToken(x);
              await Oe($, z.customToken), C = z.claims;
            } else $.currentUser && await kl($).catch(() => {
            });
          else
            C = (await o.getIdTokenResult()).claims || null;
          m({
            user: o,
            account: g.exists ? g.account : null,
            appConfig: g.appConfig || null,
            claims: C,
            profileState: g.exists ? "ready" : "missing",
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
    [j, x, $]
  );
  ve(() => {
    if (!Y || !n || !j) {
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
    let o = !1, N = null, g = null;
    const C = Ve(
      n,
      (G) => {
        if (N == null || N(), N = null, g = null, !o) {
          if (!G) {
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
          m((z) => ({
            ...z,
            user: G,
            profileState: "loading",
            loading: !0
          })), W(G, !1), S && (N = Je(
            Qe(S, "accounts", G.uid),
            (z) => {
              if (o || !z.exists()) return;
              const il = z.data(), bl = typeof il.claimsVersion == "number" ? il.claimsVersion : 1;
              g !== null && bl !== g && W(G, !0), g = bl;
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
      o = !0, N == null || N(), C();
    };
  }, [Y, n, j, S, W]);
  const B = H(
    () => ue({
      profileState: b.profileState,
      account: b.account,
      appId: x,
      appConfig: b.appConfig
    }),
    [b.profileState, b.account, x, b.appConfig]
  ), ll = K(async () => {
    if (!(!n || P.pendingCredential)) {
      L({ type: "set-error", error: null });
      try {
        const o = new de();
        o.setCustomParameters({ prompt: "select_account" }), await Ke({
          auth: n,
          provider: o,
          signInWithPopup: Xe,
          credentialFromError: de.credentialFromError
        }), L({ type: "google-login-succeeded" });
      } catch (o) {
        if (o instanceof lt)
          L({ type: "link-required", credential: o.credential, email: o.email });
        else {
          const N = o;
          L({ type: "set-error", error: pe(N == null ? void 0 : N.code) });
        }
        throw o;
      }
    }
  }, [n, P.pendingCredential]), al = K(
    async (o, N) => {
      if (n) {
        L({ type: "set-error", error: null });
        try {
          await et({
            auth: n,
            email: o,
            password: N,
            pendingCredential: P.pendingCredential,
            signInWithEmailAndPassword: Ue,
            linkWithCredential: qe,
            signOut: kl
          }), L({ type: "password-login-succeeded" });
        } catch (g) {
          const C = g;
          throw L({ type: "set-error", error: pe(C == null ? void 0 : C.code, { stage: C == null ? void 0 : C.stage }) }), g;
        }
      }
    },
    [n, P.pendingCredential]
  ), sl = K(() => {
    L({ type: "cancel-link" });
  }, []), nl = K(async () => {
    L({ type: "logout" }), await Promise.all([
      n ? kl(n) : Promise.resolve(),
      $ ? kl($) : Promise.resolve()
    ]);
  }, [n, $]), T = K(async () => {
    b.user && await W(b.user, !0);
  }, [b.user, W]), Cl = H(
    () => ({
      user: b.user,
      account: b.account,
      appConfig: b.appConfig,
      claims: b.claims,
      access: B,
      accessDeniedReason: B.reason,
      loading: b.loading,
      error: P.error,
      isSuperAdmin: B.isSuperAdmin,
      isAppAdmin: B.isAppAdmin,
      pendingGoogleEmail: P.pendingEmail,
      hasModule: (o) => tt(B, o),
      loginWithGoogle: ll,
      loginWithPassword: al,
      cancelGoogleLink: sl,
      logout: nl,
      refreshAccess: T,
      client: j
    }),
    [
      b.user,
      b.account,
      b.appConfig,
      b.claims,
      b.loading,
      B,
      P.error,
      P.pendingEmail,
      ll,
      al,
      sl,
      nl,
      T,
      j
    ]
  );
  return /* @__PURE__ */ t(Ne.Provider, { value: Cl, children: ml });
}
function pt() {
  const n = ze(Ne);
  if (!n) throw new Error("useLtpsAuth must be used within LtpsAuthProvider");
  return n;
}
const Gl = "__custom__", me = 4;
function be(n, u) {
  const S = n.trim();
  return u === Gl ? S.toLowerCase() : `${S}@${u}`.toLowerCase();
}
function hl(n) {
  if (!n || n.roles.length === 0) return "user";
  const u = n.roles.find((S) => !S.isAdmin);
  return (u == null ? void 0 : u.key) || n.roles[0].key;
}
function J(n, u) {
  return (n == null ? void 0 : n.roles.find((S) => S.key === u)) || null;
}
function Q(n, u) {
  return n && typeof n == "object" && "message" in n && typeof n.message == "string" ? n.message : u;
}
const ge = {
  校長室: { bg: "#F2EAF9", fg: "#5B3A82" },
  教務處: { bg: "#E6F1F8", fg: "#0F4C66" },
  學務處: { bg: "#FFF4DC", fg: "#8A5A00" },
  總務處: { bg: "#E8F2EE", fg: "#1F5F52" },
  人事室: { bg: "#FBE9F2", fg: "#7A224B" },
  會計室: { bg: "#FDECE8", fg: "#9A3825" },
  輔導室: { bg: "#EAF5E6", fg: "#2C5420" },
  幼兒園: { bg: "#FBEAE2", fg: "#823D1E" },
  其他: { bg: "#EDEAE2", fg: "#545A54" }
};
function nt(n) {
  return ge[n || "其他"] || ge.其他;
}
function ht({
  mode: n = "app",
  appId: u = "finance",
  functions: S = null,
  client: $ = null,
  currentUid: x = null,
  hubUrl: Y,
  xlsxModule: ml,
  title: j,
  subtitle: b
}) {
  var te, ae;
  const m = H(
    () => $ || (S ? fe(S) : null),
    [$, S]
  ), [P, L] = p(!0), [W, B] = p(null), [ll, al] = p(!1), [sl, nl] = p(n === "hub"), [T, Cl] = p([]), [o, N] = p(u), [g, C] = p(pl[u] || null), [G, z] = p([]), [il, bl] = p([]), [gl, _l] = p(""), [el, wl] = p("ALL"), [_, tl] = p("all"), [Rl, M] = p(null), [Hl, E] = p(null), [vl, R] = p(null), [ye, Wl] = p(null), [rl, fl] = p(null), [Nl, Sl] = p(null), [w, V] = p(null), [Ae, zl] = p(null), [ke, yl] = p(!1), [y, X] = p(() => ({
    name: "",
    emailLocal: "",
    emailDomain: Bl[0],
    dept: U[0],
    jobTitle: "",
    role: hl(pl[u] || null),
    modules: []
  })), [Ce, Il] = p(null), [Ol, Vl] = p(!1), [Xl, El] = p(null), [A, ol] = p(null), [q, ql] = p(u), [Ll, Tl] = p("editor"), [Ul, Ml] = p([]), [we, Fl] = p(null), Jl = Ie(null), [k, cl] = p(null), I = K(async () => {
    if (!m) {
      L(!1), B("尚未連接校級帳號管理服務。");
      return;
    }
    L(!0), B(null);
    try {
      if (n === "hub") {
        const l = await m.listHubAccounts();
        al(l.canManage), nl(!0), Cl(l.apps), bl(l.accounts);
        const a = l.apps.find((e) => e.id === o) || l.apps[0] || null;
        a && (C(a), N(a.id));
      } else {
        const l = await m.listAppAccounts(u);
        al(l.canManage), nl(l.isSuperAdmin), C(l.appConfig), z(l.accounts);
      }
    } catch (l) {
      B(Q(l, "無法載入帳號資料，請確認您的存取權限或稍後再試。"));
    } finally {
      L(!1);
    }
  }, [m, n, u, o]);
  ve(() => {
    I();
  }, [I]);
  const c = H(() => n === "hub" ? T.find((l) => l.id === o) || g || pl[o] || null : g || pl[u] || null, [n, T, o, g, u]), D = H(() => n === "hub" ? il.map((l) => {
    var a;
    return {
      ...l,
      appAccess: ((a = l.apps) == null ? void 0 : a[o]) || null,
      allApps: l.apps || {}
    };
  }) : G.map((l) => ({
    ...l,
    allApps: l.appAccess ? { [u]: l.appAccess } : {}
  })), [n, il, G, o, u]), Al = H(() => {
    const l = D.length;
    if (n === "hub") {
      const r = D.filter((F) => F.globalStatus === "active").length, d = D.filter((F) => F.isSuperAdmin && F.globalStatus === "active").length, v = D.filter((F) => F.globalStatus === "disabled").length;
      return { total: l, active: r, admins: d, disabled: v };
    }
    const a = D.filter((r) => {
      var d;
      return r.globalStatus === "active" && ((d = r.appAccess) == null ? void 0 : d.status) === "active";
    }).length, e = D.filter((r) => {
      var v;
      if (r.globalStatus !== "active" || ((v = r.appAccess) == null ? void 0 : v.status) !== "active") return !1;
      const d = J(c, r.appAccess.role);
      return !!(d != null && d.isAdmin || r.isSuperAdmin);
    }).length, i = l - a;
    return { total: l, active: a, admins: e, disabled: i };
  }, [D, n, c]), Ql = H(() => {
    const l = gl.trim().toLowerCase();
    return D.filter((a) => {
      var r, d, v;
      if (el !== "ALL" && (a.dept || "其他") !== el) return !1;
      const e = n === "hub" ? a.globalStatus === "active" : a.globalStatus === "active" && ((r = a.appAccess) == null ? void 0 : r.status) === "active", i = n === "hub" ? a.isSuperAdmin : !!((v = J(c, (d = a.appAccess) == null ? void 0 : d.role)) != null && v.isAdmin || a.isSuperAdmin);
      return _ === "active" && !e || _ === "disabled" && e || _ === "admin" && (!e || !i) ? !1 : l ? a.name.toLowerCase().includes(l) || a.email.toLowerCase().includes(l) || (a.dept || "").toLowerCase().includes(l) || (a.jobTitle || "").toLowerCase().includes(l) : !0;
    });
  }, [D, gl, el, _, n, c]), Yl = H(() => {
    const l = /* @__PURE__ */ new Map();
    U.forEach((e, i) => l.set(e, i));
    const a = /* @__PURE__ */ new Map();
    return Ql.forEach((e) => {
      const i = e.dept || "其他", r = a.get(i) || [];
      r.push(e), a.set(i, r);
    }), Array.from(a.entries()).sort(([e], [i]) => {
      const r = l.has(e) ? l.get(e) : 99, d = l.has(i) ? l.get(i) : 99;
      return r !== d ? r - d : e.localeCompare(i, "zh-Hant");
    }).map(([e, i]) => ({ dept: e, items: i }));
  }, [Ql]), Zl = H(() => {
    const l = /* @__PURE__ */ new Set();
    return D.forEach((a) => l.add(a.dept || "其他")), U.filter((a) => l.has(a));
  }, [D]), Se = () => {
    El(null), Il(null), X({
      name: "",
      emailLocal: "",
      emailDomain: Bl[0],
      dept: U[0],
      jobTitle: "",
      role: hl(c),
      modules: []
    }), yl(!0);
  }, Ee = async () => {
    if (!m) return;
    Vl(!0), El(null), E(null);
    const l = be(y.emailLocal, y.emailDomain);
    try {
      const a = n === "app" ? u : o, e = await m.createAccount({
        appId: a,
        name: y.name,
        email: l,
        dept: y.dept,
        jobTitle: y.jobTitle,
        role: y.role,
        modules: y.modules
      });
      yl(!1), E(
        e.attachedExisting ? `已為既有校內帳號（${l}）開通「${(c == null ? void 0 : c.shortName) || a}」權限。` : `帳號 ${l} 已建立，現在可使用 Google 帳號登入系統。`
      ), await I();
    } catch (a) {
      El(Q(a, "新增帳號失敗，請檢查欄位後再試。"));
    } finally {
      Vl(!1);
    }
  }, Le = (l) => {
    var a, e;
    M(null), E(null), Sl(l.uid), zl(null), V({
      name: l.name,
      dept: l.dept || U[0],
      jobTitle: l.jobTitle || "",
      role: ((a = l.appAccess) == null ? void 0 : a.role) || hl(c),
      modules: [...((e = l.appAccess) == null ? void 0 : e.modules) || []]
    });
  }, Te = async () => {
    if (!(!m || !Nl || !w)) {
      R(Nl), M(null), E(null);
      try {
        await m.updateAccount({
          uid: Nl,
          appId: n === "app" ? u : null,
          name: w.name,
          dept: w.dept,
          jobTitle: w.jobTitle,
          ...n === "app" ? { role: w.role, modules: w.modules } : {}
        }), Sl(null), V(null), E("帳號資料與權限已更新。"), await I();
      } catch (l) {
        M(Q(l, "更新失敗，請稍後再試。"));
      } finally {
        R(null);
      }
    }
  }, Kl = async (l, a, e) => {
    if (m) {
      R(l), M(null), E(null);
      try {
        await m.setAppStatus({ uid: l, appId: a, status: e }), E(e === "disabled" ? "已停用該帳號在本系統的權限（不影響其他校務系統）。" : "已重新啟用該帳號在本系統的權限。"), await I();
      } catch (i) {
        M(Q(i, "狀態更新失敗。"));
      } finally {
        R(null);
      }
    }
  }, le = async (l, a) => {
    if (m) {
      R(l), M(null), E(null);
      try {
        await m.setGlobalStatus({ uid: l, status: a }), E(a === "disabled" ? "已執行全校停用並撤銷登入工作階段。" : "已重新啟用全校帳號。"), await I();
      } catch (e) {
        M(Q(e, "全校狀態更新失敗。"));
      } finally {
        R(null);
      }
    }
  }, Me = async (l, a) => {
    if (m) {
      R(l), M(null), E(null);
      try {
        await m.setSuperAdmin({ uid: l, isSuperAdmin: a }), E(a ? "已授予校級超級管理員身分。" : "已移除校級超級管理員身分。"), await I();
      } catch (e) {
        M(Q(e, "校級超管設定失敗。"));
      } finally {
        R(null);
      }
    }
  }, Fe = (l, a) => {
    var r;
    const e = T.find((d) => d.id === o) || T[0];
    if (!e) return;
    const i = (r = l.apps) == null ? void 0 : r[e.id];
    ol(l), ql(e.id), Tl((i == null ? void 0 : i.role) || hl(e)), Ml([...(i == null ? void 0 : i.modules) || []]), Fl(null);
  }, $e = (l) => {
    var i;
    ql(l);
    const a = T.find((r) => r.id === l) || null, e = (i = A == null ? void 0 : A.apps) == null ? void 0 : i[l];
    Tl((e == null ? void 0 : e.role) || hl(a)), Ml([...(e == null ? void 0 : e.modules) || []]), Fl(null);
  }, Pe = async () => {
    var l, a;
    if (!(!m || !A)) {
      R(A.uid), M(null), E(null);
      try {
        await m.updateAccount({
          uid: A.uid,
          appId: q,
          name: A.name,
          dept: A.dept || U[0],
          jobTitle: A.jobTitle || "",
          role: Ll,
          modules: Ul
        }), ((a = (l = A.apps) == null ? void 0 : l[q]) == null ? void 0 : a.status) === "disabled" && await m.setAppStatus({
          uid: A.uid,
          appId: q,
          status: "active"
        }), ol(null), E("已更新該帳號的系統權限並同步憑證。"), await I();
      } catch (e) {
        M(Q(e, "儲存系統權限失敗。"));
      } finally {
        R(null);
      }
    }
  }, ee = async () => {
    if (ml) return ml;
    const l = await import("xlsx");
    return l.default || l;
  }, De = async () => {
    if (c)
      try {
        const l = await ee(), a = at(c, l);
        l.writeFile(a, `${c.shortName || c.id}-帳號匯入範本.xlsx`);
      } catch {
        M("無法載入 Excel 匯出套件（xlsx），請確認已安裝相依套件。");
      }
  }, xe = async (l) => {
    var e;
    const a = (e = l.target.files) == null ? void 0 : e[0];
    if (l.target.value = "", !(!a || !m)) {
      cl({ status: "parsing" }), M(null), E(null);
      try {
        const i = await ee(), r = await a.arrayBuffer(), d = i.read(r, { type: "array" }), v = st(d, i);
        if (v.error) {
          cl({ status: "error", error: v.error });
          return;
        }
        cl({ status: "uploading" });
        const F = n === "app" ? u : o, dl = await m.importAccounts({ appId: F, rows: v.rows });
        cl({ status: "done", results: dl.results }), await I();
      } catch (i) {
        cl({ status: "error", error: Q(i, "匯入失敗，請確認檔案格式後再試。") });
      }
    }
  }, je = (l, a) => {
    if (!a || a.length === 0) return null;
    const e = a.map((d) => {
      var v;
      return ((v = l == null ? void 0 : l.modules.find((F) => F.key === d)) == null ? void 0 : v.label) || d;
    }), i = e.slice(0, me), r = e.slice(me);
    return /* @__PURE__ */ s(ul, { children: [
      i.map((d) => /* @__PURE__ */ t("span", { className: "ltps-ah-badge ltps-ah-badge-accent", children: d }, d)),
      r.length > 0 && /* @__PURE__ */ s("span", { className: "ltps-ah-badge ltps-ah-badge-neutral", title: r.join("、"), children: [
        "+",
        r.length
      ] })
    ] });
  }, $l = (l, a, e, i) => {
    if (!l || l.modules.length === 0) return null;
    const r = l.modules.find((d) => d.key === i);
    return /* @__PURE__ */ s("div", { className: "ltps-ah-module-grid", children: [
      /* @__PURE__ */ t("div", { className: "ltps-ah-filter-group", children: l.modules.map((d) => {
        const v = a.includes(d.key);
        return /* @__PURE__ */ t(
          "button",
          {
            type: "button",
            className: `ltps-ah-chip${v ? " is-active" : ""}`,
            onClick: () => e(d.key),
            children: d.label
          },
          d.key
        );
      }) }),
      /* @__PURE__ */ t("div", { className: "ltps-ah-module-desc", children: r ? /* @__PURE__ */ s(ul, { children: [
        /* @__PURE__ */ t("div", { style: { fontWeight: 700, color: "var(--ltps-ah-ink)", marginBottom: 2 }, children: r.label }),
        /* @__PURE__ */ t("div", { children: r.desc || "此模組無額外說明" })
      ] }) : "點選左側模組即可勾選並查看功能說明" })
    ] });
  }, Be = j || (n === "hub" ? "全校教職員帳號與權限管理" : `${(c == null ? void 0 : c.shortName) || u} 帳號管理`), Ge = b || (n === "hub" ? "統一管理全校教職員主檔、跨系統權限指派、校級超管與離職全校停權。" : "由全校統一帳號中心提供；本頁異動僅影響本系統權限，不影響教職員在其他校務系統的登入。"), Z = T.find((l) => l.id === q) || null, Pl = J(Z, Ll), Dl = J(c, y.role), xl = J(c, w == null ? void 0 : w.role);
  return /* @__PURE__ */ s("div", { className: "ltps-ah-root", children: [
    /* @__PURE__ */ s("div", { className: "ltps-ah-header", children: [
      /* @__PURE__ */ s("div", { children: [
        /* @__PURE__ */ t("h2", { className: "ltps-ah-title", children: Be }),
        /* @__PURE__ */ t("p", { className: "ltps-ah-subtitle", children: Ge })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-actions", children: [
        ll && /* @__PURE__ */ s(ul, { children: [
          /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-primary", onClick: Se, children: "＋ 新增帳號" }),
          /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn", onClick: () => void De(), children: "下載範例檔" }),
          /* @__PURE__ */ t(
            "button",
            {
              type: "button",
              className: "ltps-ah-btn",
              onClick: () => {
                var l;
                return (l = Jl.current) == null ? void 0 : l.click();
              },
              disabled: (k == null ? void 0 : k.status) === "parsing" || (k == null ? void 0 : k.status) === "uploading",
              children: "匯入 Excel"
            }
          ),
          /* @__PURE__ */ t(
            "input",
            {
              ref: Jl,
              type: "file",
              accept: ".xlsx,.xls",
              style: { display: "none" },
              onChange: (l) => void xe(l)
            }
          )
        ] }),
        n === "app" && sl && he(Y) && /* @__PURE__ */ t(
          "a",
          {
            className: "ltps-ah-btn",
            href: he(Y) || void 0,
            target: "_blank",
            rel: "noopener noreferrer",
            children: "開啟全校帳號管理後台 ↗"
          }
        )
      ] })
    ] }),
    !ll && !P && !W && /* @__PURE__ */ t("div", { className: "ltps-ah-banner ltps-ah-banner-info", children: "目前為唯讀檢視模式；新增、編輯或停用帳號需具備本系統管理者或校級超級管理員身分。" }),
    W && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
      "⚠ ",
      W
    ] }),
    Rl && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
      "⚠ ",
      Rl
    ] }),
    Hl && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-ok", children: [
      "✓ ",
      Hl
    ] }),
    k && /* @__PURE__ */ s("div", { className: `ltps-ah-banner ${k.status === "error" ? "ltps-ah-banner-error" : "ltps-ah-banner-info"}`, children: [
      k.status === "parsing" && "正在解析 Excel 檔案…",
      k.status === "uploading" && "正在批次建立與同步權限，請稍候…",
      k.status === "error" && `⚠ 匯入失敗：${k.error}`,
      k.status === "done" && (() => {
        const l = k.results.filter((i) => i.ok).length, a = k.results.filter((i) => i.ok && i.attachedExisting).length, e = k.results.filter((i) => !i.ok);
        return /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ s("strong", { children: [
            "批次匯入完成：成功 ",
            l,
            " 筆（其中 ",
            a,
            " 筆直接開通既有校內帳號），失敗 ",
            e.length,
            " 筆。"
          ] }),
          e.length > 0 && /* @__PURE__ */ t("ul", { style: { margin: "6px 0 0 18px", padding: 0 }, children: e.map((i) => /* @__PURE__ */ s("li", { children: [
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
      /* @__PURE__ */ s(
        "button",
        {
          type: "button",
          className: `ltps-ah-stat-card${_ === "all" ? " is-active" : ""}`,
          onClick: () => tl("all"),
          children: [
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-label", children: n === "hub" ? "全校帳號數" : "本系統帳號數" }),
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-value", children: Al.total })
          ]
        }
      ),
      /* @__PURE__ */ s(
        "button",
        {
          type: "button",
          className: `ltps-ah-stat-card${_ === "active" ? " is-active" : ""}`,
          onClick: () => tl("active"),
          children: [
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-label", children: "啟用中" }),
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-accent)" }, children: Al.active })
          ]
        }
      ),
      /* @__PURE__ */ s(
        "button",
        {
          type: "button",
          className: `ltps-ah-stat-card${_ === "admin" ? " is-active" : ""}`,
          onClick: () => tl("admin"),
          children: [
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-label", children: n === "hub" ? "校級超級管理員" : "管理者" }),
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-purple)" }, children: Al.admins })
          ]
        }
      ),
      /* @__PURE__ */ s(
        "button",
        {
          type: "button",
          className: `ltps-ah-stat-card${_ === "disabled" ? " is-active" : ""}`,
          onClick: () => tl("disabled"),
          children: [
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-label", children: "已停用" }),
            /* @__PURE__ */ t("div", { className: "ltps-ah-stat-value", style: { color: "var(--ltps-ah-danger)" }, children: Al.disabled })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ s("div", { className: "ltps-ah-toolbar", children: [
      /* @__PURE__ */ t(
        "input",
        {
          type: "search",
          "aria-label": "搜尋姓名、Email、處室或職稱",
          className: "ltps-ah-input ltps-ah-search",
          placeholder: "搜尋姓名、Email、處室或職稱…",
          value: gl,
          onChange: (l) => _l(l.target.value)
        }
      ),
      n === "hub" && T.length > 0 && /* @__PURE__ */ t(
        "select",
        {
          "aria-label": "預設新增與匯入目標系統",
          className: "ltps-ah-select",
          style: { width: 200 },
          value: o,
          onChange: (l) => N(l.target.value),
          children: T.map((l) => /* @__PURE__ */ s("option", { value: l.id, children: [
            "匯入／新增目標：",
            l.shortName
          ] }, l.id))
        }
      ),
      /* @__PURE__ */ t("div", { className: "ltps-ah-filter-group", children: [
        ["all", "全部"],
        ["active", "啟用中"],
        ["admin", n === "hub" ? "校級超管" : "管理者"],
        ["disabled", "已停用"]
      ].map(([l, a]) => /* @__PURE__ */ t(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${_ === l ? " is-active" : ""}`,
          onClick: () => tl(l),
          children: a
        },
        l
      )) })
    ] }),
    Zl.length > 1 && /* @__PURE__ */ s("div", { className: "ltps-ah-dept-bar", role: "tablist", "aria-label": "處室篩選", children: [
      /* @__PURE__ */ t(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${el === "ALL" ? " is-active" : ""}`,
          onClick: () => wl("ALL"),
          children: "全部處室"
        }
      ),
      Zl.map((l) => /* @__PURE__ */ t(
        "button",
        {
          type: "button",
          className: `ltps-ah-chip${el === l ? " is-active" : ""}`,
          onClick: () => wl(l),
          children: l
        },
        l
      ))
    ] }),
    P ? /* @__PURE__ */ t("div", { className: "ltps-ah-card", "aria-busy": "true", "aria-label": "正在載入帳號資料", children: [0, 1, 2].map((l) => /* @__PURE__ */ t("div", { className: "ltps-ah-row", children: /* @__PURE__ */ s("div", { style: { display: "flex", alignItems: "center", gap: 12 }, children: [
      /* @__PURE__ */ t("div", { className: "ltps-ah-avatar", style: { background: "#EEEBE2" } }),
      /* @__PURE__ */ s("div", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 8 }, children: [
        /* @__PURE__ */ t("div", { className: "ltps-ah-skeleton-line", style: { width: "32%" } }),
        /* @__PURE__ */ t("div", { className: "ltps-ah-skeleton-line", style: { width: "54%" } })
      ] })
    ] }) }, l)) }) : Yl.length === 0 ? /* @__PURE__ */ s("div", { className: "ltps-ah-card ltps-ah-empty", children: [
      "目前沒有符合條件的帳號資料。",
      (gl || el !== "ALL" || _ !== "all") && /* @__PURE__ */ t("div", { style: { marginTop: 10 }, children: /* @__PURE__ */ t(
        "button",
        {
          type: "button",
          className: "ltps-ah-btn ltps-ah-btn-sm",
          onClick: () => {
            _l(""), wl("ALL"), tl("all");
          },
          children: "清除篩選條件"
        }
      ) })
    ] }) : Yl.map(({ dept: l, items: a }) => /* @__PURE__ */ s("div", { className: "ltps-ah-card", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-group-header", children: [
        /* @__PURE__ */ t("span", { children: l }),
        /* @__PURE__ */ s("span", { style: { fontWeight: 500, color: "var(--ltps-ah-ink-muted)" }, children: [
          a.length,
          " 人"
        ] })
      ] }),
      a.map((e) => {
        var ne, ie, re;
        const i = !!(x && e.uid === x), r = vl === e.uid, d = Nl === e.uid, v = e.globalStatus !== "active", F = n === "app" && ((ne = e.appAccess) == null ? void 0 : ne.status) !== "active", dl = !sl && e.isSuperAdmin, se = nt(e.dept), _e = (e.name || e.email || "?").trim().slice(0, 1).toUpperCase();
        return /* @__PURE__ */ s(
          "div",
          {
            className: `ltps-ah-row${v || F ? " is-disabled" : ""}`,
            children: [
              /* @__PURE__ */ s("div", { className: "ltps-ah-row-main", children: [
                /* @__PURE__ */ s("div", { className: "ltps-ah-person-wrap", children: [
                  /* @__PURE__ */ t(
                    "span",
                    {
                      className: "ltps-ah-avatar",
                      style: { background: se.bg, color: se.fg },
                      "aria-hidden": "true",
                      children: _e
                    }
                  ),
                  /* @__PURE__ */ s("div", { className: "ltps-ah-person", children: [
                    /* @__PURE__ */ s("div", { className: "ltps-ah-person-name", children: [
                      /* @__PURE__ */ t("span", { children: e.name }),
                      e.jobTitle && /* @__PURE__ */ t("span", { style: { fontSize: 12, fontWeight: 500, color: "var(--ltps-ah-ink-muted)" }, children: e.jobTitle }),
                      e.isSuperAdmin && /* @__PURE__ */ t("span", { className: "ltps-ah-badge ltps-ah-badge-super", children: "校級超管" }),
                      v && /* @__PURE__ */ t("span", { className: "ltps-ah-badge ltps-ah-badge-danger", children: "全校停用" }),
                      !v && F && /* @__PURE__ */ t("span", { className: "ltps-ah-badge ltps-ah-badge-warn", children: "本系統已停權" })
                    ] }),
                    /* @__PURE__ */ s("div", { className: "ltps-ah-person-email-row", children: [
                      /* @__PURE__ */ t("span", { children: e.email }),
                      typeof navigator < "u" && navigator.clipboard && /* @__PURE__ */ t(
                        "button",
                        {
                          type: "button",
                          className: "ltps-ah-btn ltps-ah-btn-ghost",
                          title: "複製 Email",
                          onClick: () => {
                            navigator.clipboard.writeText(e.email).then(() => {
                              Wl(e.uid), window.setTimeout(() => Wl((h) => h === e.uid ? null : h), 1600);
                            }).catch(() => {
                            });
                          },
                          children: ye === e.uid ? "✓ 已複製" : "複製"
                        }
                      )
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ s("div", { className: "ltps-ah-badges", children: [
                  n === "app" && e.appAccess && /* @__PURE__ */ s(ul, { children: [
                    /* @__PURE__ */ t("span", { className: "ltps-ah-badge ltps-ah-badge-neutral", children: ((ie = J(c, e.appAccess.role)) == null ? void 0 : ie.label) || e.appAccess.role }),
                    (re = J(c, e.appAccess.role)) != null && re.isAdmin ? /* @__PURE__ */ t("span", { className: "ltps-ah-badge ltps-ah-badge-accent", children: "全部模組" }) : je(c, e.appAccess.modules)
                  ] }),
                  n === "hub" && Object.entries(e.allApps).map(([h, f]) => {
                    var ce;
                    const O = T.find((Re) => Re.id === h) || pl[h] || null, oe = ((ce = J(O, f.role)) == null ? void 0 : ce.label) || f.role, jl = f.status === "active";
                    return /* @__PURE__ */ s(
                      "span",
                      {
                        className: `ltps-ah-badge ${jl ? "ltps-ah-badge-accent" : "ltps-ah-badge-neutral"}`,
                        title: `${(O == null ? void 0 : O.name) || h}：${oe}（${jl ? "啟用" : "停權"}）`,
                        children: [
                          (O == null ? void 0 : O.shortName) || h,
                          " · ",
                          oe,
                          jl ? "" : " (停)"
                        ]
                      },
                      h
                    );
                  })
                ] }),
                ll && !d && /* @__PURE__ */ s("div", { className: "ltps-ah-row-actions", children: [
                  /* @__PURE__ */ t(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-sm",
                      disabled: r || dl,
                      title: dl ? "系統管理者無法修改校級超級管理員" : "編輯資料與權限",
                      onClick: () => Le(e),
                      children: "編輯"
                    }
                  ),
                  n === "app" && e.appAccess && !v && /* @__PURE__ */ t(
                    "button",
                    {
                      type: "button",
                      className: `ltps-ah-btn ltps-ah-btn-sm${e.appAccess.status === "active" ? " ltps-ah-btn-danger" : ""}`,
                      disabled: r || dl || (i || e.isBootstrap) && e.appAccess.status === "active",
                      onClick: () => {
                        var h;
                        return void Kl(
                          e.uid,
                          u,
                          ((h = e.appAccess) == null ? void 0 : h.status) === "active" ? "disabled" : "active"
                        );
                      },
                      children: e.appAccess.status === "active" ? "停用本系統" : "啟用本系統"
                    }
                  ),
                  n === "hub" && /* @__PURE__ */ s(ul, { children: [
                    /* @__PURE__ */ t(
                      "button",
                      {
                        type: "button",
                        className: "ltps-ah-btn ltps-ah-btn-sm",
                        disabled: r,
                        onClick: () => Fe({ ...e, apps: e.allApps }),
                        children: "指派系統"
                      }
                    ),
                    /* @__PURE__ */ t(
                      "button",
                      {
                        type: "button",
                        className: "ltps-ah-btn ltps-ah-btn-sm",
                        disabled: r || e.isBootstrap || i && e.isSuperAdmin,
                        onClick: () => void Me(e.uid, !e.isSuperAdmin),
                        children: e.isSuperAdmin ? "取消超管" : "設為超管"
                      }
                    ),
                    /* @__PURE__ */ t(
                      "button",
                      {
                        type: "button",
                        className: `ltps-ah-btn ltps-ah-btn-sm${e.globalStatus === "active" ? " ltps-ah-btn-danger" : ""}`,
                        disabled: r || e.isBootstrap || i && e.globalStatus === "active",
                        onClick: () => {
                          e.globalStatus === "active" ? fl({ uid: e.uid, name: e.name, email: e.email }) : le(e.uid, "active");
                        },
                        children: e.globalStatus === "active" ? "全校停用" : "恢復啟用"
                      }
                    )
                  ] })
                ] })
              ] }),
              d && w && /* @__PURE__ */ s("div", { className: "ltps-ah-editor", children: [
                /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "姓名" }),
                    /* @__PURE__ */ t(
                      "input",
                      {
                        className: "ltps-ah-input",
                        value: w.name,
                        onChange: (h) => V((f) => f && { ...f, name: h.target.value })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "處室" }),
                    /* @__PURE__ */ t(
                      "select",
                      {
                        className: "ltps-ah-select",
                        value: w.dept,
                        onChange: (h) => V((f) => f && { ...f, dept: h.target.value }),
                        children: U.map((h) => /* @__PURE__ */ t("option", { value: h, children: h }, h))
                      }
                    )
                  ] }),
                  /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "職稱（選填）" }),
                    /* @__PURE__ */ t(
                      "input",
                      {
                        className: "ltps-ah-input",
                        value: w.jobTitle,
                        onChange: (h) => V((f) => f && { ...f, jobTitle: h.target.value })
                      }
                    )
                  ] }),
                  n === "app" && c && /* @__PURE__ */ s("div", { children: [
                    /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "本系統角色" }),
                    /* @__PURE__ */ t("div", { className: "ltps-ah-filter-group", children: c.roles.map((h) => /* @__PURE__ */ t(
                      "button",
                      {
                        type: "button",
                        className: `ltps-ah-chip${w.role === h.key ? " is-active" : ""}`,
                        onClick: () => V((f) => f && { ...f, role: h.key }),
                        children: h.label
                      },
                      h.key
                    )) })
                  ] })
                ] }),
                n === "app" && (xl == null ? void 0 : xl.supportsModules) && /* @__PURE__ */ s("div", { children: [
                  /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "負責模組" }),
                  $l(
                    c,
                    w.modules,
                    (h) => {
                      zl(h), V(
                        (f) => f && {
                          ...f,
                          modules: f.modules.includes(h) ? f.modules.filter((O) => O !== h) : [...f.modules, h]
                        }
                      );
                    },
                    Ae
                  )
                ] }),
                /* @__PURE__ */ s("div", { className: "ltps-ah-actions", style: { justifyContent: "flex-end" }, children: [
                  /* @__PURE__ */ t(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-sm",
                      onClick: () => {
                        Sl(null), V(null);
                      },
                      children: "取消"
                    }
                  ),
                  /* @__PURE__ */ t(
                    "button",
                    {
                      type: "button",
                      className: "ltps-ah-btn ltps-ah-btn-primary ltps-ah-btn-sm",
                      disabled: r,
                      onClick: () => void Te(),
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
    ke && /* @__PURE__ */ t("div", { className: "ltps-ah-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": "新增帳號", children: /* @__PURE__ */ s("div", { className: "ltps-ah-modal", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-header", children: [
        /* @__PURE__ */ s("strong", { style: { fontSize: 15 }, children: [
          "新增帳號（",
          (c == null ? void 0 : c.shortName) || u,
          "）"
        ] }),
        /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => yl(!1), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", children: [
        /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-info", children: [
          "若此 Email 已存在於全校帳號名單中，系統會自動為其開通「",
          (c == null ? void 0 : c.name) || u,
          "」權限，無需重複建立。"
        ] }),
        /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "姓名" }),
            /* @__PURE__ */ t(
              "input",
              {
                "aria-label": "姓名",
                className: "ltps-ah-input",
                placeholder: "例如：王小明",
                value: y.name,
                onChange: (l) => X((a) => ({ ...a, name: l.target.value }))
              }
            )
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "帳號（Google 登入）" }),
            /* @__PURE__ */ s("div", { className: "ltps-ah-email-row", children: [
              /* @__PURE__ */ t(
                "input",
                {
                  "aria-label": "帳號名稱",
                  className: "ltps-ah-input",
                  placeholder: y.emailDomain === Gl ? "完整 Email" : "帳號名稱",
                  value: y.emailLocal,
                  onChange: (l) => X((a) => ({ ...a, emailLocal: l.target.value }))
                }
              ),
              /* @__PURE__ */ s(
                "select",
                {
                  "aria-label": "網域",
                  className: "ltps-ah-select",
                  style: { width: 155, flex: "none" },
                  value: y.emailDomain,
                  onChange: (l) => X((a) => ({ ...a, emailDomain: l.target.value })),
                  children: [
                    Bl.map((l) => /* @__PURE__ */ s("option", { value: l, children: [
                      "@",
                      l
                    ] }, l)),
                    /* @__PURE__ */ t("option", { value: Gl, children: "自行輸入" })
                  ]
                }
              )
            ] }),
            y.emailLocal.trim() && /* @__PURE__ */ s("div", { style: { fontSize: 11.5, color: "var(--ltps-ah-ink-muted)", marginTop: 4 }, children: [
              "將使用帳號：",
              be(y.emailLocal, y.emailDomain)
            ] })
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "處室" }),
            /* @__PURE__ */ t(
              "select",
              {
                "aria-label": "處室",
                className: "ltps-ah-select",
                value: y.dept,
                onChange: (l) => X((a) => ({ ...a, dept: l.target.value })),
                children: U.map((l) => /* @__PURE__ */ t("option", { value: l, children: l }, l))
              }
            )
          ] }),
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "職稱（選填）" }),
            /* @__PURE__ */ t(
              "input",
              {
                "aria-label": "職稱",
                className: "ltps-ah-input",
                placeholder: "例如：教學組長",
                value: y.jobTitle,
                onChange: (l) => X((a) => ({ ...a, jobTitle: l.target.value }))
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
          /* @__PURE__ */ t("div", { className: "ltps-ah-filter-group", children: c.roles.map((l) => /* @__PURE__ */ t(
            "button",
            {
              type: "button",
              className: `ltps-ah-chip${y.role === l.key ? " is-active" : ""}`,
              onClick: () => X((a) => ({ ...a, role: l.key })),
              children: l.label
            },
            l.key
          )) })
        ] }),
        (Dl == null ? void 0 : Dl.supportsModules) && /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "負責模組" }),
          $l(
            c,
            y.modules,
            (l) => {
              Il(l), X((a) => ({
                ...a,
                modules: a.modules.includes(l) ? a.modules.filter((e) => e !== l) : [...a.modules, l]
              }));
            },
            Ce
          )
        ] }),
        Xl && /* @__PURE__ */ s("div", { className: "ltps-ah-banner ltps-ah-banner-error", children: [
          "⚠ ",
          Xl
        ] })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn", onClick: () => yl(!1), children: "取消" }),
        /* @__PURE__ */ t(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-primary",
            disabled: Ol,
            onClick: () => void Ee(),
            children: Ol ? "處理中…" : "確認建立"
          }
        )
      ] })
    ] }) }),
    A && /* @__PURE__ */ t("div", { className: "ltps-ah-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": "指派系統權限", children: /* @__PURE__ */ s("div", { className: "ltps-ah-modal", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-header", children: [
        /* @__PURE__ */ s("strong", { style: { fontSize: 15 }, children: [
          "指派系統權限：",
          A.name,
          "（",
          A.email,
          "）"
        ] }),
        /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => ol(null), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", children: [
        /* @__PURE__ */ s("div", { className: "ltps-ah-form-grid", children: [
          /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "選擇系統" }),
            /* @__PURE__ */ t(
              "select",
              {
                className: "ltps-ah-select",
                value: q,
                onChange: (l) => $e(l.target.value),
                children: T.map((l) => /* @__PURE__ */ s("option", { value: l.id, children: [
                  l.name,
                  "（",
                  l.id,
                  "）"
                ] }, l.id))
              }
            )
          ] }),
          Z && /* @__PURE__ */ s("div", { children: [
            /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "角色" }),
            /* @__PURE__ */ t("div", { className: "ltps-ah-filter-group", children: Z.roles.map((l) => /* @__PURE__ */ t(
              "button",
              {
                type: "button",
                className: `ltps-ah-chip${Ll === l.key ? " is-active" : ""}`,
                onClick: () => Tl(l.key),
                children: l.label
              },
              l.key
            )) })
          ] })
        ] }),
        (Pl == null ? void 0 : Pl.supportsModules) && /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ t("label", { className: "ltps-ah-label", children: "負責模組" }),
          $l(
            Z,
            Ul,
            (l) => {
              Fl(l), Ml(
                (a) => a.includes(l) ? a.filter((e) => e !== l) : [...a, l]
              );
            },
            we
          )
        ] }),
        ((ae = (te = A.apps) == null ? void 0 : te[q]) == null ? void 0 : ae.status) === "active" && /* @__PURE__ */ t("div", { style: { marginTop: 12 }, children: /* @__PURE__ */ s(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-danger ltps-ah-btn-sm",
            disabled: vl === A.uid,
            onClick: async () => {
              await Kl(A.uid, q, "disabled"), ol(null);
            },
            children: [
              "停用此人在「",
              (Z == null ? void 0 : Z.shortName) || q,
              "」的權限"
            ]
          }
        ) })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn", onClick: () => ol(null), children: "取消" }),
        /* @__PURE__ */ t(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-primary",
            disabled: vl === A.uid,
            onClick: () => void Pe(),
            children: "儲存權限"
          }
        )
      ] })
    ] }) }),
    rl && /* @__PURE__ */ t("div", { className: "ltps-ah-modal-backdrop", role: "dialog", "aria-modal": "true", "aria-label": "確認全校停用", children: /* @__PURE__ */ s("div", { className: "ltps-ah-modal ltps-ah-modal-sm", children: [
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-header", children: [
        /* @__PURE__ */ t("strong", { style: { fontSize: 15, color: "var(--ltps-ah-danger)" }, children: "確認執行全校停用？" }),
        /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn ltps-ah-btn-sm", onClick: () => fl(null), children: "✕" })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-body", style: { fontSize: 13.5, lineHeight: 1.7, color: "var(--ltps-ah-ink-secondary)" }, children: [
        "您即將停用 ",
        /* @__PURE__ */ t("strong", { children: rl.name }),
        "（",
        /* @__PURE__ */ t("code", { children: rl.email }),
        "）的",
        /* @__PURE__ */ t("strong", { children: "全校帳號" }),
        "：",
        /* @__PURE__ */ s("ul", { style: { margin: "8px 0 0", paddingLeft: 20 }, children: [
          /* @__PURE__ */ s("li", { children: [
            "此人將無法登入",
            /* @__PURE__ */ t("strong", { children: "所有" }),
            "已接入的校務系統。"
          ] }),
          /* @__PURE__ */ t("li", { children: "系統將立即撤銷其現有的登入工作階段（Refresh Token）。" }),
          /* @__PURE__ */ t("li", { children: "若只需關閉單一系統權限，請改按「指派系統」進行調整。" })
        ] })
      ] }),
      /* @__PURE__ */ s("div", { className: "ltps-ah-modal-footer", children: [
        /* @__PURE__ */ t("button", { type: "button", className: "ltps-ah-btn", onClick: () => fl(null), children: "取消" }),
        /* @__PURE__ */ t(
          "button",
          {
            type: "button",
            className: "ltps-ah-btn ltps-ah-btn-danger-solid",
            disabled: vl === rl.uid,
            onClick: async () => {
              const l = rl;
              fl(null), await le(l.uid, "disabled");
            },
            children: "確認全校停用"
          }
        )
      ] })
    ] }) })
  ] });
}
export {
  ht as L,
  ut as a,
  pt as u
};
