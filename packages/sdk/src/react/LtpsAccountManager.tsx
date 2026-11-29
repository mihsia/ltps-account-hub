import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Functions } from 'firebase/functions';

import {
  DEFAULT_APPS,
  EMAIL_DOMAIN_OPTIONS,
  VALID_DEPTS,
  buildAccountImportWorkbook,
  createAccountHubClient,
  parseAccountImportWorkbook,
  sanitizeExternalUrl,
  type AccountHubClient,
  type AppAccessRecord,
  type AppAccountRecord,
  type AppDefinition,
  type HubAccountRecord,
  type ImportRowResult,
  type XlsxLike,
} from '../core';
import './styles.css';

const CUSTOM_DOMAIN = '__custom__';
const MAX_VISIBLE_MODULES = 4;

type StatusFilter = 'all' | 'active' | 'admin' | 'disabled';

interface CreateFormState {
  name: string;
  emailLocal: string;
  emailDomain: string;
  dept: string;
  jobTitle: string;
  role: string;
  modules: string[];
}

interface EditFormState {
  name: string;
  dept: string;
  jobTitle: string;
  role: string;
  modules: string[];
}

function composeEmail(local: string, domain: string): string {
  const trimmed = local.trim();
  if (domain === CUSTOM_DOMAIN) return trimmed.toLowerCase();
  return `${trimmed}@${domain}`.toLowerCase();
}

function defaultRoleForApp(appConfig: AppDefinition | null): string {
  if (!appConfig || appConfig.roles.length === 0) return 'user';
  const nonAdmin = appConfig.roles.find((r) => !r.isAdmin);
  return nonAdmin?.key || appConfig.roles[0].key;
}

function roleDefFor(appConfig: AppDefinition | null, roleKey?: string | null) {
  return appConfig?.roles.find((r) => r.key === roleKey) || null;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

export interface LtpsAccountManagerProps {
  /** 'app' 為嵌入式單一系統管理模式；'hub' 為校級超級管理員全校模式 */
  mode?: 'app' | 'hub';
  /** mode='app' 時必填；mode='hub' 時可選填做預設系統篩選 */
  appId?: string;
  /** Firebase Functions 實例（或直接傳入 client 便於測試） */
  functions?: Functions | null;
  /** 可選：注入預先建立的 AccountHubClient（測試或進階用途） */
  client?: AccountHubClient | null;
  /** 目前登入者 UID（用於前端防誤按自我停用／降權，後端亦會再次驗證） */
  currentUid?: string | null;
  /** 獨立全校帳號管理後台網址（若具超管權限則顯示快捷按鈕） */
  hubUrl?: string;
  /** 可選：直接傳入 xlsx 套件（若未傳入則於點擊匯出／匯入時動態載入） */
  xlsxModule?: XlsxLike & {
    read: (data: ArrayBuffer, opts?: Record<string, unknown>) => { SheetNames?: string[]; Sheets?: Record<string, unknown> };
    writeFile: (wb: unknown, filename: string) => void;
  };
  /** 標題覆寫 */
  title?: string;
  /** 副標題覆寫 */
  subtitle?: string;
}

const DEPT_AVATAR_PALETTE: Record<string, { bg: string; fg: string }> = {
  校長室: { bg: '#F2EAF9', fg: '#5B3A82' },
  教務處: { bg: '#E6F1F8', fg: '#0F4C66' },
  學務處: { bg: '#FFF4DC', fg: '#8A5A00' },
  總務處: { bg: '#E8F2EE', fg: '#1F5F52' },
  人事室: { bg: '#FBE9F2', fg: '#7A224B' },
  會計室: { bg: '#FDECE8', fg: '#9A3825' },
  輔導室: { bg: '#EAF5E6', fg: '#2C5420' },
  幼兒園: { bg: '#FBEAE2', fg: '#823D1E' },
  其他: { bg: '#EDEAE2', fg: '#545A54' },
};

function avatarStyleForDept(dept?: string) {
  return DEPT_AVATAR_PALETTE[dept || '其他'] || DEPT_AVATAR_PALETTE['其他'];
}

export function LtpsAccountManager({
  mode = 'app',
  appId = 'finance',
  functions = null,
  client: injectedClient = null,
  currentUid = null,
  hubUrl,
  xlsxModule,
  title,
  subtitle,
}: LtpsAccountManagerProps) {
  const client = useMemo(
    () => injectedClient || (functions ? createAccountHubClient(functions) : null),
    [injectedClient, functions],
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(mode === 'hub');
  const [apps, setApps] = useState<AppDefinition[]>([]);
  const [activeAppId, setActiveAppId] = useState<string>(appId);
  const [appConfig, setAppConfig] = useState<AppDefinition | null>(DEFAULT_APPS[appId] || null);
  const [appAccounts, setAppAccounts] = useState<AppAccountRecord[]>([]);
  const [hubAccounts, setHubAccounts] = useState<HubAccountRecord[]>([]);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const [confirmGlobalDisable, setConfirmGlobalDisable] = useState<{ uid: string; name: string; email: string } | null>(null);

  // 編輯狀態
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [editPreviewMod, setEditPreviewMod] = useState<string | null>(null);

  // 新增 Modal 狀態
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState<CreateFormState>(() => ({
    name: '',
    emailLocal: '',
    emailDomain: EMAIL_DOMAIN_OPTIONS[0],
    dept: VALID_DEPTS[0],
    jobTitle: '',
    role: defaultRoleForApp(DEFAULT_APPS[appId] || null),
    modules: [],
  }));
  const [addPreviewMod, setAddPreviewMod] = useState<string | null>(null);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Hub 模式：管理單一使用者的多系統權限 Modal
  const [hubAppModalAccount, setHubAppModalAccount] = useState<HubAccountRecord | null>(null);
  const [hubModalAppId, setHubModalAppId] = useState<string>(appId);
  const [hubModalRole, setHubModalRole] = useState<string>('editor');
  const [hubModalModules, setHubModalModules] = useState<string[]>([]);
  const [hubModalPreviewMod, setHubModalPreviewMod] = useState<string | null>(null);

  // Excel 匯入狀態
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importState, setImportState] = useState<
    | null
    | { status: 'parsing' | 'uploading' }
    | { status: 'error'; error: string }
    | { status: 'done'; results: ImportRowResult[] }
  >(null);

  const loadData = useCallback(async () => {
    if (!client) {
      setLoading(false);
      setLoadError('尚未連接校級帳號管理服務。');
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      if (mode === 'hub') {
        const res = await client.listHubAccounts();
        setCanManage(res.canManage);
        setIsSuperAdmin(true);
        setApps(res.apps);
        setHubAccounts(res.accounts);
        const matched = res.apps.find((a) => a.id === activeAppId) || res.apps[0] || null;
        if (matched) {
          setAppConfig(matched);
          setActiveAppId(matched.id);
        }
      } else {
        const res = await client.listAppAccounts(appId);
        setCanManage(res.canManage);
        setIsSuperAdmin(res.isSuperAdmin);
        setAppConfig(res.appConfig);
        setAppAccounts(res.accounts);
      }
    } catch (err) {
      setLoadError(getErrorMessage(err, '無法載入帳號資料，請確認您的存取權限或稍後再試。'));
    } finally {
      setLoading(false);
    }
  }, [client, mode, appId, activeAppId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const effectiveAppConfig = useMemo(() => {
    if (mode === 'hub') {
      return apps.find((a) => a.id === activeAppId) || appConfig || DEFAULT_APPS[activeAppId] || null;
    }
    return appConfig || DEFAULT_APPS[appId] || null;
  }, [mode, apps, activeAppId, appConfig, appId]);

  // 統一的清單項目視圖
  const normalizedRows = useMemo(() => {
    if (mode === 'hub') {
      return hubAccounts.map((acc) => ({
        ...acc,
        appAccess: acc.apps?.[activeAppId] || null,
        allApps: acc.apps || {},
      }));
    }
    return appAccounts.map((acc) => ({
      ...acc,
      allApps: acc.appAccess ? { [appId]: acc.appAccess } : {},
    }));
  }, [mode, hubAccounts, appAccounts, activeAppId, appId]);

  const stats = useMemo(() => {
    const total = normalizedRows.length;
    if (mode === 'hub') {
      const active = normalizedRows.filter((a) => a.globalStatus === 'active').length;
      const superAdmins = normalizedRows.filter((a) => a.isSuperAdmin && a.globalStatus === 'active').length;
      const disabled = normalizedRows.filter((a) => a.globalStatus === 'disabled').length;
      return { total, active, admins: superAdmins, disabled };
    }
    const active = normalizedRows.filter((a) => a.globalStatus === 'active' && a.appAccess?.status === 'active').length;
    const admins = normalizedRows.filter((a) => {
      if (a.globalStatus !== 'active' || a.appAccess?.status !== 'active') return false;
      const roleDef = roleDefFor(effectiveAppConfig, a.appAccess.role);
      return Boolean(roleDef?.isAdmin || a.isSuperAdmin);
    }).length;
    const disabled = total - active;
    return { total, active, admins, disabled };
  }, [normalizedRows, mode, effectiveAppConfig]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return normalizedRows.filter((acc) => {
      if (deptFilter !== 'ALL' && (acc.dept || '其他') !== deptFilter) return false;
      const isEffectivelyActive = mode === 'hub'
        ? acc.globalStatus === 'active'
        : acc.globalStatus === 'active' && acc.appAccess?.status === 'active';
      const isRowAdmin = mode === 'hub'
        ? acc.isSuperAdmin
        : Boolean(roleDefFor(effectiveAppConfig, acc.appAccess?.role)?.isAdmin || acc.isSuperAdmin);

      if (statusFilter === 'active' && !isEffectivelyActive) return false;
      if (statusFilter === 'disabled' && isEffectivelyActive) return false;
      if (statusFilter === 'admin' && (!isEffectivelyActive || !isRowAdmin)) return false;

      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q)
        || acc.email.toLowerCase().includes(q)
        || (acc.dept || '').toLowerCase().includes(q)
        || (acc.jobTitle || '').toLowerCase().includes(q)
      );
    });
  }, [normalizedRows, search, deptFilter, statusFilter, mode, effectiveAppConfig]);

  const deptGroups = useMemo(() => {
    const order = new Map<string, number>();
    VALID_DEPTS.forEach((d, idx) => order.set(d, idx));
    const map = new Map<string, typeof filteredRows>();
    filteredRows.forEach((row) => {
      const dept = row.dept || '其他';
      const list = map.get(dept) || [];
      list.push(row);
      map.set(dept, list);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => {
        const oa = order.has(a) ? order.get(a)! : 99;
        const ob = order.has(b) ? order.get(b)! : 99;
        return oa !== ob ? oa - ob : a.localeCompare(b, 'zh-Hant');
      })
      .map(([dept, items]) => ({ dept, items }));
  }, [filteredRows]);

  const availableDepts = useMemo(() => {
    const set = new Set<string>();
    normalizedRows.forEach((r) => set.add(r.dept || '其他'));
    return VALID_DEPTS.filter((d) => set.has(d));
  }, [normalizedRows]);

  // -------------------------------------------------------------------------
  // 操作處理
  // -------------------------------------------------------------------------

  const openAddModal = () => {
    setAddError(null);
    setAddPreviewMod(null);
    setAddForm({
      name: '',
      emailLocal: '',
      emailDomain: EMAIL_DOMAIN_OPTIONS[0],
      dept: VALID_DEPTS[0],
      jobTitle: '',
      role: defaultRoleForApp(effectiveAppConfig),
      modules: [],
    });
    setAdding(true);
  };

  const handleCreate = async () => {
    if (!client) return;
    setAddSubmitting(true);
    setAddError(null);
    setActionSuccess(null);
    const email = composeEmail(addForm.emailLocal, addForm.emailDomain);
    try {
      const targetAppId = mode === 'app' ? appId : activeAppId;
      const res = await client.createAccount({
        appId: targetAppId,
        name: addForm.name,
        email,
        dept: addForm.dept,
        jobTitle: addForm.jobTitle,
        role: addForm.role,
        modules: addForm.modules,
      });
      setAdding(false);
      setActionSuccess(
        res.attachedExisting
          ? `已為既有校內帳號（${email}）開通「${effectiveAppConfig?.shortName || targetAppId}」權限。`
          : `帳號 ${email} 已建立，現在可使用 Google 帳號登入系統。`,
      );
      await loadData();
    } catch (err) {
      setAddError(getErrorMessage(err, '新增帳號失敗，請檢查欄位後再試。'));
    } finally {
      setAddSubmitting(false);
    }
  };

  const startEdit = (row: (typeof normalizedRows)[number]) => {
    setActionError(null);
    setActionSuccess(null);
    setEditingUid(row.uid);
    setEditPreviewMod(null);
    setEditForm({
      name: row.name,
      dept: row.dept || VALID_DEPTS[0],
      jobTitle: row.jobTitle || '',
      role: row.appAccess?.role || defaultRoleForApp(effectiveAppConfig),
      modules: [...(row.appAccess?.modules || [])],
    });
  };

  const handleSaveEdit = async () => {
    if (!client || !editingUid || !editForm) return;
    setBusyUid(editingUid);
    setActionError(null);
    setActionSuccess(null);
    try {
      await client.updateAccount({
        uid: editingUid,
        appId: mode === 'app' ? appId : null,
        name: editForm.name,
        dept: editForm.dept,
        jobTitle: editForm.jobTitle,
        ...(mode === 'app' ? { role: editForm.role, modules: editForm.modules } : {}),
      });
      setEditingUid(null);
      setEditForm(null);
      setActionSuccess('帳號資料與權限已更新。');
      await loadData();
    } catch (err) {
      setActionError(getErrorMessage(err, '更新失敗，請稍後再試。'));
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleAppStatus = async (uid: string, targetAppId: string, nextStatus: 'active' | 'disabled') => {
    if (!client) return;
    setBusyUid(uid);
    setActionError(null);
    setActionSuccess(null);
    try {
      await client.setAppStatus({ uid, appId: targetAppId, status: nextStatus });
      setActionSuccess(nextStatus === 'disabled' ? '已停用該帳號在本系統的權限（不影響其他校務系統）。' : '已重新啟用該帳號在本系統的權限。');
      await loadData();
    } catch (err) {
      setActionError(getErrorMessage(err, '狀態更新失敗。'));
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleGlobalStatus = async (uid: string, nextStatus: 'active' | 'disabled') => {
    if (!client) return;
    setBusyUid(uid);
    setActionError(null);
    setActionSuccess(null);
    try {
      await client.setGlobalStatus({ uid, status: nextStatus });
      setActionSuccess(nextStatus === 'disabled' ? '已執行全校停用並撤銷登入工作階段。' : '已重新啟用全校帳號。');
      await loadData();
    } catch (err) {
      setActionError(getErrorMessage(err, '全校狀態更新失敗。'));
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleSuperAdmin = async (uid: string, nextVal: boolean) => {
    if (!client) return;
    setBusyUid(uid);
    setActionError(null);
    setActionSuccess(null);
    try {
      await client.setSuperAdmin({ uid, isSuperAdmin: nextVal });
      setActionSuccess(nextVal ? '已授予校級超級管理員身分。' : '已移除校級超級管理員身分。');
      await loadData();
    } catch (err) {
      setActionError(getErrorMessage(err, '校級超管設定失敗。'));
    } finally {
      setBusyUid(null);
    }
  };

  // Hub 模式：開啟單一帳號的多系統權限指派 Modal
  const openHubAppModal = (acc: HubAccountRecord, initialAppId?: string) => {
    const targetApp = apps.find((a) => a.id === (initialAppId || activeAppId)) || apps[0];
    if (!targetApp) return;
    const existing = acc.apps?.[targetApp.id];
    setHubAppModalAccount(acc);
    setHubModalAppId(targetApp.id);
    setHubModalRole(existing?.role || defaultRoleForApp(targetApp));
    setHubModalModules([...(existing?.modules || [])]);
    setHubModalPreviewMod(null);
  };

  const handleHubModalAppChange = (nextAppId: string) => {
    setHubModalAppId(nextAppId);
    const targetApp = apps.find((a) => a.id === nextAppId) || null;
    const existing = hubAppModalAccount?.apps?.[nextAppId];
    setHubModalRole(existing?.role || defaultRoleForApp(targetApp));
    setHubModalModules([...(existing?.modules || [])]);
    setHubModalPreviewMod(null);
  };

  const handleSaveHubAppAccess = async () => {
    if (!client || !hubAppModalAccount) return;
    setBusyUid(hubAppModalAccount.uid);
    setActionError(null);
    setActionSuccess(null);
    try {
      await client.updateAccount({
        uid: hubAppModalAccount.uid,
        appId: hubModalAppId,
        name: hubAppModalAccount.name,
        dept: hubAppModalAccount.dept || VALID_DEPTS[0],
        jobTitle: hubAppModalAccount.jobTitle || '',
        role: hubModalRole,
        modules: hubModalModules,
      });
      // 若該系統原本是停用狀態，同步重新啟用
      if (hubAppModalAccount.apps?.[hubModalAppId]?.status === 'disabled') {
        await client.setAppStatus({
          uid: hubAppModalAccount.uid,
          appId: hubModalAppId,
          status: 'active',
        });
      }
      setHubAppModalAccount(null);
      setActionSuccess('已更新該帳號的系統權限並同步憑證。');
      await loadData();
    } catch (err) {
      setActionError(getErrorMessage(err, '儲存系統權限失敗。'));
    } finally {
      setBusyUid(null);
    }
  };

  // Excel 範本下載與匯入
  const loadXlsx = async () => {
    if (xlsxModule) return xlsxModule;
    const mod = await import('xlsx');
    return (mod.default || mod) as unknown as NonNullable<LtpsAccountManagerProps['xlsxModule']>;
  };

  const handleDownloadTemplate = async () => {
    if (!effectiveAppConfig) return;
    try {
      const XLSX = await loadXlsx();
      const wb = buildAccountImportWorkbook(effectiveAppConfig, XLSX);
      XLSX.writeFile(wb, `${effectiveAppConfig.shortName || effectiveAppConfig.id}-帳號匯入範本.xlsx`);
    } catch {
      setActionError('無法載入 Excel 匯出套件（xlsx），請確認已安裝相依套件。');
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !client) return;

    setImportState({ status: 'parsing' });
    setActionError(null);
    setActionSuccess(null);

    try {
      const XLSX = await loadXlsx();
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const parsed = parseAccountImportWorkbook(wb, XLSX);
      if (parsed.error) {
        setImportState({ status: 'error', error: parsed.error });
        return;
      }

      setImportState({ status: 'uploading' });
      const targetAppId = mode === 'app' ? appId : activeAppId;
      const res = await client.importAccounts({ appId: targetAppId, rows: parsed.rows });
      setImportState({ status: 'done', results: res.results });
      await loadData();
    } catch (err) {
      setImportState({ status: 'error', error: getErrorMessage(err, '匯入失敗，請確認檔案格式後再試。') });
    }
  };

  const renderModulePills = (cfg: AppDefinition | null, moduleKeys?: string[]) => {
    if (!moduleKeys || moduleKeys.length === 0) return null;
    const labels = moduleKeys.map((k) => cfg?.modules.find((m) => m.key === k)?.label || k);
    const visible = labels.slice(0, MAX_VISIBLE_MODULES);
    const overflow = labels.slice(MAX_VISIBLE_MODULES);
    return (
      <>
        {visible.map((lbl) => (
          <span key={lbl} className="ltps-ah-badge ltps-ah-badge-accent">{lbl}</span>
        ))}
        {overflow.length > 0 && (
          <span className="ltps-ah-badge ltps-ah-badge-neutral" title={overflow.join('、')}>
            +{overflow.length}
          </span>
        )}
      </>
    );
  };

  const renderModulePicker = (
    cfg: AppDefinition | null,
    selected: string[],
    onToggle: (key: string) => void,
    previewKey: string | null,
  ) => {
    if (!cfg || cfg.modules.length === 0) return null;
    const activeMod = cfg.modules.find((m) => m.key === previewKey);
    return (
      <div className="ltps-ah-module-grid">
        <div className="ltps-ah-filter-group">
          {cfg.modules.map((m) => {
            const on = selected.includes(m.key);
            return (
              <button
                key={m.key}
                type="button"
                className={`ltps-ah-chip${on ? ' is-active' : ''}`}
                onClick={() => onToggle(m.key)}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <div className="ltps-ah-module-desc">
          {activeMod ? (
            <>
              <div style={{ fontWeight: 700, color: 'var(--ltps-ah-ink)', marginBottom: 2 }}>{activeMod.label}</div>
              <div>{activeMod.desc || '此模組無額外說明'}</div>
            </>
          ) : (
            '點選左側模組即可勾選並查看功能說明'
          )}
        </div>
      </div>
    );
  };

  const headerTitle = title || (mode === 'hub' ? '全校教職員帳號與權限管理' : `${effectiveAppConfig?.shortName || appId} 帳號管理`);
  const headerSubtitle = subtitle || (
    mode === 'hub'
      ? '統一管理全校教職員主檔、跨系統權限指派、校級超管與離職全校停權。'
      : '由全校統一帳號中心提供；本頁異動僅影響本系統權限，不影響教職員在其他校務系統的登入。'
  );

  const hubModalAppConfig = apps.find((a) => a.id === hubModalAppId) || null;
  const hubModalRoleDef = roleDefFor(hubModalAppConfig, hubModalRole);
  const addRoleDef = roleDefFor(effectiveAppConfig, addForm.role);
  const editRoleDef = roleDefFor(effectiveAppConfig, editForm?.role);

  return (
    <div className="ltps-ah-root">
      <div className="ltps-ah-header">
        <div>
          <h2 className="ltps-ah-title">{headerTitle}</h2>
          <p className="ltps-ah-subtitle">{headerSubtitle}</p>
        </div>
        <div className="ltps-ah-actions">
          {canManage && (
            <>
              <button type="button" className="ltps-ah-btn ltps-ah-btn-primary" onClick={openAddModal}>
                ＋ 新增帳號
              </button>
              <button type="button" className="ltps-ah-btn" onClick={() => void handleDownloadTemplate()}>
                下載範例檔
              </button>
              <button
                type="button"
                className="ltps-ah-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={importState?.status === 'parsing' || importState?.status === 'uploading'}
              >
                匯入 Excel
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                style={{ display: 'none' }}
                onChange={(e) => void handleImportFile(e)}
              />
            </>
          )}
          {mode === 'app' && isSuperAdmin && sanitizeExternalUrl(hubUrl) && (
            <a
              className="ltps-ah-btn"
              href={sanitizeExternalUrl(hubUrl) || undefined}
              target="_blank"
              rel="noopener noreferrer"
            >
              開啟全校帳號管理後台 ↗
            </a>
          )}
        </div>
      </div>

      {!canManage && !loading && !loadError && (
        <div className="ltps-ah-banner ltps-ah-banner-info">
          目前為唯讀檢視模式；新增、編輯或停用帳號需具備本系統管理者或校級超級管理員身分。
        </div>
      )}

      {loadError && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {loadError}</div>}
      {actionError && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {actionError}</div>}
      {actionSuccess && <div className="ltps-ah-banner ltps-ah-banner-ok">✓ {actionSuccess}</div>}

      {importState && (
        <div className={`ltps-ah-banner ${importState.status === 'error' ? 'ltps-ah-banner-error' : 'ltps-ah-banner-info'}`}>
          {importState.status === 'parsing' && '正在解析 Excel 檔案…'}
          {importState.status === 'uploading' && '正在批次建立與同步權限，請稍候…'}
          {importState.status === 'error' && `⚠ 匯入失敗：${importState.error}`}
          {importState.status === 'done' && (() => {
            const okCount = importState.results.filter((r) => r.ok).length;
            const attachedCount = importState.results.filter((r) => r.ok && r.attachedExisting).length;
            const failed = importState.results.filter((r) => !r.ok);
            return (
              <div>
                <strong>
                  批次匯入完成：成功 {okCount} 筆（其中 {attachedCount} 筆直接開通既有校內帳號），失敗 {failed.length} 筆。
                </strong>
                {failed.length > 0 && (
                  <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                    {failed.map((f) => (
                      <li key={`${f.row}-${f.email}`}>
                        第 {f.row} 列（{f.name || f.email || '未填寫'}）：{f.error}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* 統計摘要（可直接點選切換篩選） */}
      <div className="ltps-ah-stats">
        <button
          type="button"
          className={`ltps-ah-stat-card${statusFilter === 'all' ? ' is-active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          <div className="ltps-ah-stat-label">{mode === 'hub' ? '全校帳號數' : '本系統帳號數'}</div>
          <div className="ltps-ah-stat-value">{stats.total}</div>
        </button>
        <button
          type="button"
          className={`ltps-ah-stat-card${statusFilter === 'active' ? ' is-active' : ''}`}
          onClick={() => setStatusFilter('active')}
        >
          <div className="ltps-ah-stat-label">啟用中</div>
          <div className="ltps-ah-stat-value" style={{ color: 'var(--ltps-ah-accent)' }}>{stats.active}</div>
        </button>
        <button
          type="button"
          className={`ltps-ah-stat-card${statusFilter === 'admin' ? ' is-active' : ''}`}
          onClick={() => setStatusFilter('admin')}
        >
          <div className="ltps-ah-stat-label">{mode === 'hub' ? '校級超級管理員' : '管理者'}</div>
          <div className="ltps-ah-stat-value" style={{ color: 'var(--ltps-ah-purple)' }}>{stats.admins}</div>
        </button>
        <button
          type="button"
          className={`ltps-ah-stat-card${statusFilter === 'disabled' ? ' is-active' : ''}`}
          onClick={() => setStatusFilter('disabled')}
        >
          <div className="ltps-ah-stat-label">已停用</div>
          <div className="ltps-ah-stat-value" style={{ color: 'var(--ltps-ah-danger)' }}>{stats.disabled}</div>
        </button>
      </div>

      {/* 搜尋與篩選工具列 */}
      <div className="ltps-ah-toolbar">
        <input
          type="search"
          aria-label="搜尋姓名、Email、處室或職稱"
          className="ltps-ah-input ltps-ah-search"
          placeholder="搜尋姓名、Email、處室或職稱…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {mode === 'hub' && apps.length > 0 && (
          <select
            aria-label="預設新增與匯入目標系統"
            className="ltps-ah-select"
            style={{ width: 200 }}
            value={activeAppId}
            onChange={(e) => setActiveAppId(e.target.value)}
          >
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                匯入／新增目標：{a.shortName}
              </option>
            ))}
          </select>
        )}
        <div className="ltps-ah-filter-group">
          {([
            ['all', '全部'],
            ['active', '啟用中'],
            ['admin', mode === 'hub' ? '校級超管' : '管理者'],
            ['disabled', '已停用'],
          ] as [StatusFilter, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`ltps-ah-chip${statusFilter === key ? ' is-active' : ''}`}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {availableDepts.length > 1 && (
        <div className="ltps-ah-dept-bar" role="tablist" aria-label="處室篩選">
          <button
            type="button"
            className={`ltps-ah-chip${deptFilter === 'ALL' ? ' is-active' : ''}`}
            onClick={() => setDeptFilter('ALL')}
          >
            全部處室
          </button>
          {availableDepts.map((dept) => (
            <button
              key={dept}
              type="button"
              className={`ltps-ah-chip${deptFilter === dept ? ' is-active' : ''}`}
              onClick={() => setDeptFilter(dept)}
            >
              {dept}
            </button>
          ))}
        </div>
      )}

      {/* 清單區 */}
      {loading ? (
        <div className="ltps-ah-card" aria-busy="true" aria-label="正在載入帳號資料">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="ltps-ah-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ltps-ah-avatar" style={{ background: '#EEEBE2' }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="ltps-ah-skeleton-line" style={{ width: '32%' }} />
                  <div className="ltps-ah-skeleton-line" style={{ width: '54%' }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : deptGroups.length === 0 ? (
        <div className="ltps-ah-card ltps-ah-empty">
          目前沒有符合條件的帳號資料。
          {(search || deptFilter !== 'ALL' || statusFilter !== 'all') && (
            <div style={{ marginTop: 10 }}>
              <button
                type="button"
                className="ltps-ah-btn ltps-ah-btn-sm"
                onClick={() => { setSearch(''); setDeptFilter('ALL'); setStatusFilter('all'); }}
              >
                清除篩選條件
              </button>
            </div>
          )}
        </div>
      ) : (
        deptGroups.map(({ dept, items }) => (
          <div key={dept} className="ltps-ah-card">
            <div className="ltps-ah-group-header">
              <span>{dept}</span>
              <span style={{ fontWeight: 500, color: 'var(--ltps-ah-ink-muted)' }}>{items.length} 人</span>
            </div>
            {items.map((acc) => {
              const isSelf = Boolean(currentUid && acc.uid === currentUid);
              const isBusy = busyUid === acc.uid;
              const isEditing = editingUid === acc.uid;
              const isGloballyDisabled = acc.globalStatus !== 'active';
              const isAppDisabled = mode === 'app' && acc.appAccess?.status !== 'active';
              const lockedForAppAdmin = !isSuperAdmin && acc.isSuperAdmin;
              const avColor = avatarStyleForDept(acc.dept);
              const initialChar = (acc.name || acc.email || '?').trim().slice(0, 1).toUpperCase();

              return (
                <div
                  key={acc.uid}
                  className={`ltps-ah-row${isGloballyDisabled || isAppDisabled ? ' is-disabled' : ''}`}
                >
                  <div className="ltps-ah-row-main">
                    <div className="ltps-ah-person-wrap">
                      <span
                        className="ltps-ah-avatar"
                        style={{ background: avColor.bg, color: avColor.fg }}
                        aria-hidden="true"
                      >
                        {initialChar}
                      </span>
                      <div className="ltps-ah-person">
                        <div className="ltps-ah-person-name">
                          <span>{acc.name}</span>
                          {acc.jobTitle && (
                            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ltps-ah-ink-muted)' }}>
                              {acc.jobTitle}
                            </span>
                          )}
                          {acc.isSuperAdmin && (
                            <span className="ltps-ah-badge ltps-ah-badge-super">校級超管</span>
                          )}
                          {isGloballyDisabled && (
                            <span className="ltps-ah-badge ltps-ah-badge-danger">全校停用</span>
                          )}
                          {!isGloballyDisabled && isAppDisabled && (
                            <span className="ltps-ah-badge ltps-ah-badge-warn">本系統已停權</span>
                          )}
                        </div>
                        <div className="ltps-ah-person-email-row">
                          <span>{acc.email}</span>
                          {typeof navigator !== 'undefined' && navigator.clipboard && (
                            <button
                              type="button"
                              className="ltps-ah-btn ltps-ah-btn-ghost"
                              title="複製 Email"
                              onClick={() => {
                                void navigator.clipboard.writeText(acc.email).then(() => {
                                  setCopiedUid(acc.uid);
                                  window.setTimeout(() => setCopiedUid((cur) => (cur === acc.uid ? null : cur)), 1600);
                                }).catch(() => {});
                              }}
                            >
                              {copiedUid === acc.uid ? '✓ 已複製' : '複製'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="ltps-ah-badges">
                      {mode === 'app' && acc.appAccess && (
                        <>
                          <span className="ltps-ah-badge ltps-ah-badge-neutral">
                            {roleDefFor(effectiveAppConfig, acc.appAccess.role)?.label || acc.appAccess.role}
                          </span>
                          {roleDefFor(effectiveAppConfig, acc.appAccess.role)?.isAdmin ? (
                            <span className="ltps-ah-badge ltps-ah-badge-accent">全部模組</span>
                          ) : (
                            renderModulePills(effectiveAppConfig, acc.appAccess.modules)
                          )}
                        </>
                      )}

                      {mode === 'hub' && Object.entries(acc.allApps).map(([aid, access]: [string, AppAccessRecord]) => {
                        const cfg = apps.find((a) => a.id === aid) || DEFAULT_APPS[aid] || null;
                        const roleLbl = roleDefFor(cfg, access.role)?.label || access.role;
                        const active = access.status === 'active';
                        return (
                          <span
                            key={aid}
                            className={`ltps-ah-badge ${active ? 'ltps-ah-badge-accent' : 'ltps-ah-badge-neutral'}`}
                            title={`${cfg?.name || aid}：${roleLbl}（${active ? '啟用' : '停權'}）`}
                          >
                            {cfg?.shortName || aid} · {roleLbl}{!active ? ' (停)' : ''}
                          </span>
                        );
                      })}
                    </div>

                    {canManage && !isEditing && (
                      <div className="ltps-ah-row-actions">
                        <button
                          type="button"
                          className="ltps-ah-btn ltps-ah-btn-sm"
                          disabled={isBusy || lockedForAppAdmin}
                          title={lockedForAppAdmin ? '系統管理者無法修改校級超級管理員' : '編輯資料與權限'}
                          onClick={() => startEdit(acc)}
                        >
                          編輯
                        </button>

                        {mode === 'app' && acc.appAccess && !isGloballyDisabled && (
                          <button
                            type="button"
                            className={`ltps-ah-btn ltps-ah-btn-sm${acc.appAccess.status === 'active' ? ' ltps-ah-btn-danger' : ''}`}
                            disabled={isBusy || lockedForAppAdmin || ((isSelf || acc.isBootstrap) && acc.appAccess.status === 'active')}
                            onClick={() =>
                              void handleToggleAppStatus(
                                acc.uid,
                                appId,
                                acc.appAccess?.status === 'active' ? 'disabled' : 'active',
                              )}
                          >
                            {acc.appAccess.status === 'active' ? '停用本系統' : '啟用本系統'}
                          </button>
                        )}

                        {mode === 'hub' && (
                          <>
                            <button
                              type="button"
                              className="ltps-ah-btn ltps-ah-btn-sm"
                              disabled={isBusy}
                              onClick={() => openHubAppModal({ ...acc, apps: acc.allApps })}
                            >
                              指派系統
                            </button>
                            <button
                              type="button"
                              className="ltps-ah-btn ltps-ah-btn-sm"
                              disabled={isBusy || acc.isBootstrap || (isSelf && acc.isSuperAdmin)}
                              onClick={() => void handleToggleSuperAdmin(acc.uid, !acc.isSuperAdmin)}
                            >
                              {acc.isSuperAdmin ? '取消超管' : '設為超管'}
                            </button>
                            <button
                              type="button"
                              className={`ltps-ah-btn ltps-ah-btn-sm${acc.globalStatus === 'active' ? ' ltps-ah-btn-danger' : ''}`}
                              disabled={isBusy || acc.isBootstrap || (isSelf && acc.globalStatus === 'active')}
                              onClick={() => {
                                if (acc.globalStatus === 'active') {
                                  setConfirmGlobalDisable({ uid: acc.uid, name: acc.name, email: acc.email });
                                } else {
                                  void handleToggleGlobalStatus(acc.uid, 'active');
                                }
                              }}
                            >
                              {acc.globalStatus === 'active' ? '全校停用' : '恢復啟用'}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 行內編輯面板 */}
                  {isEditing && editForm && (
                    <div className="ltps-ah-editor">
                      <div className="ltps-ah-form-grid">
                        <div>
                          <label className="ltps-ah-label">姓名</label>
                          <input
                            className="ltps-ah-input"
                            value={editForm.name}
                            onChange={(e) => setEditForm((s) => s && ({ ...s, name: e.target.value }))}
                          />
                        </div>
                        <div>
                          <label className="ltps-ah-label">處室</label>
                          <select
                            className="ltps-ah-select"
                            value={editForm.dept}
                            onChange={(e) => setEditForm((s) => s && ({ ...s, dept: e.target.value }))}
                          >
                            {VALID_DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="ltps-ah-label">職稱（選填）</label>
                          <input
                            className="ltps-ah-input"
                            value={editForm.jobTitle}
                            onChange={(e) => setEditForm((s) => s && ({ ...s, jobTitle: e.target.value }))}
                          />
                        </div>
                        {mode === 'app' && effectiveAppConfig && (
                          <div>
                            <label className="ltps-ah-label">本系統角色</label>
                            <div className="ltps-ah-filter-group">
                              {effectiveAppConfig.roles.map((r) => (
                                <button
                                  key={r.key}
                                  type="button"
                                  className={`ltps-ah-chip${editForm.role === r.key ? ' is-active' : ''}`}
                                  onClick={() => setEditForm((s) => s && ({ ...s, role: r.key }))}
                                >
                                  {r.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {mode === 'app' && editRoleDef?.supportsModules && (
                        <div>
                          <label className="ltps-ah-label">負責模組</label>
                          {renderModulePicker(
                            effectiveAppConfig,
                            editForm.modules,
                            (key) => {
                              setEditPreviewMod(key);
                              setEditForm((s) =>
                                s && ({
                                  ...s,
                                  modules: s.modules.includes(key)
                                    ? s.modules.filter((m) => m !== key)
                                    : [...s.modules, key],
                                }),
                              );
                            },
                            editPreviewMod,
                          )}
                        </div>
                      )}

                      <div className="ltps-ah-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="ltps-ah-btn ltps-ah-btn-sm"
                          onClick={() => { setEditingUid(null); setEditForm(null); }}
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          className="ltps-ah-btn ltps-ah-btn-primary ltps-ah-btn-sm"
                          disabled={isBusy}
                          onClick={() => void handleSaveEdit()}
                        >
                          {isBusy ? '儲存中…' : '儲存變更'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))
      )}

      {/* 新增帳號 Modal */}
      {adding && (
        <div className="ltps-ah-modal-backdrop" role="dialog" aria-modal="true" aria-label="新增帳號">
          <div className="ltps-ah-modal">
            <div className="ltps-ah-modal-header">
              <strong style={{ fontSize: 15 }}>
                新增帳號（{effectiveAppConfig?.shortName || appId}）
              </strong>
              <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={() => setAdding(false)}>✕</button>
            </div>
            <div className="ltps-ah-modal-body">
              <div className="ltps-ah-banner ltps-ah-banner-info">
                若此 Email 已存在於全校帳號名單中，系統會自動為其開通「{effectiveAppConfig?.name || appId}」權限，無需重複建立。
              </div>

              <div className="ltps-ah-form-grid">
                <div>
                  <label className="ltps-ah-label">姓名</label>
                  <input
                    aria-label="姓名"
                    className="ltps-ah-input"
                    placeholder="例如：王小明"
                    value={addForm.name}
                    onChange={(e) => setAddForm((s) => ({ ...s, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="ltps-ah-label">帳號（Google 登入）</label>
                  <div className="ltps-ah-email-row">
                    <input
                      aria-label="帳號名稱"
                      className="ltps-ah-input"
                      placeholder={addForm.emailDomain === CUSTOM_DOMAIN ? '完整 Email' : '帳號名稱'}
                      value={addForm.emailLocal}
                      onChange={(e) => setAddForm((s) => ({ ...s, emailLocal: e.target.value }))}
                    />
                    <select
                      aria-label="網域"
                      className="ltps-ah-select"
                      style={{ width: 155, flex: 'none' }}
                      value={addForm.emailDomain}
                      onChange={(e) => setAddForm((s) => ({ ...s, emailDomain: e.target.value }))}
                    >
                      {EMAIL_DOMAIN_OPTIONS.map((d) => <option key={d} value={d}>@{d}</option>)}
                      <option value={CUSTOM_DOMAIN}>自行輸入</option>
                    </select>
                  </div>
                  {addForm.emailLocal.trim() && (
                    <div style={{ fontSize: 11.5, color: 'var(--ltps-ah-ink-muted)', marginTop: 4 }}>
                      將使用帳號：{composeEmail(addForm.emailLocal, addForm.emailDomain)}
                    </div>
                  )}
                </div>
                <div>
                  <label className="ltps-ah-label">處室</label>
                  <select
                    aria-label="處室"
                    className="ltps-ah-select"
                    value={addForm.dept}
                    onChange={(e) => setAddForm((s) => ({ ...s, dept: e.target.value }))}
                  >
                    {VALID_DEPTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="ltps-ah-label">職稱（選填）</label>
                  <input
                    aria-label="職稱"
                    className="ltps-ah-input"
                    placeholder="例如：教學組長"
                    value={addForm.jobTitle}
                    onChange={(e) => setAddForm((s) => ({ ...s, jobTitle: e.target.value }))}
                  />
                </div>
              </div>

              {effectiveAppConfig && (
                <div style={{ marginBottom: 12 }}>
                  <label className="ltps-ah-label">系統角色（{effectiveAppConfig.shortName}）</label>
                  <div className="ltps-ah-filter-group">
                    {effectiveAppConfig.roles.map((r) => (
                      <button
                        key={r.key}
                        type="button"
                        className={`ltps-ah-chip${addForm.role === r.key ? ' is-active' : ''}`}
                        onClick={() => setAddForm((s) => ({ ...s, role: r.key }))}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {addRoleDef?.supportsModules && (
                <div>
                  <label className="ltps-ah-label">負責模組</label>
                  {renderModulePicker(
                    effectiveAppConfig,
                    addForm.modules,
                    (key) => {
                      setAddPreviewMod(key);
                      setAddForm((s) => ({
                        ...s,
                        modules: s.modules.includes(key)
                          ? s.modules.filter((m) => m !== key)
                          : [...s.modules, key],
                      }));
                    },
                    addPreviewMod,
                  )}
                </div>
              )}

              {addError && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {addError}</div>}
            </div>
            <div className="ltps-ah-modal-footer">
              <button type="button" className="ltps-ah-btn" onClick={() => setAdding(false)}>取消</button>
              <button
                type="button"
                className="ltps-ah-btn ltps-ah-btn-primary"
                disabled={addSubmitting}
                onClick={() => void handleCreate()}
              >
                {addSubmitting ? '處理中…' : '確認建立'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hub 模式：指派／調整各系統權限 Modal */}
      {hubAppModalAccount && (
        <div className="ltps-ah-modal-backdrop" role="dialog" aria-modal="true" aria-label="指派系統權限">
          <div className="ltps-ah-modal">
            <div className="ltps-ah-modal-header">
              <strong style={{ fontSize: 15 }}>
                指派系統權限：{hubAppModalAccount.name}（{hubAppModalAccount.email}）
              </strong>
              <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={() => setHubAppModalAccount(null)}>✕</button>
            </div>
            <div className="ltps-ah-modal-body">
              <div className="ltps-ah-form-grid">
                <div>
                  <label className="ltps-ah-label">選擇系統</label>
                  <select
                    className="ltps-ah-select"
                    value={hubModalAppId}
                    onChange={(e) => handleHubModalAppChange(e.target.value)}
                  >
                    {apps.map((a) => <option key={a.id} value={a.id}>{a.name}（{a.id}）</option>)}
                  </select>
                </div>
                {hubModalAppConfig && (
                  <div>
                    <label className="ltps-ah-label">角色</label>
                    <div className="ltps-ah-filter-group">
                      {hubModalAppConfig.roles.map((r) => (
                        <button
                          key={r.key}
                          type="button"
                          className={`ltps-ah-chip${hubModalRole === r.key ? ' is-active' : ''}`}
                          onClick={() => setHubModalRole(r.key)}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {hubModalRoleDef?.supportsModules && (
                <div>
                  <label className="ltps-ah-label">負責模組</label>
                  {renderModulePicker(
                    hubModalAppConfig,
                    hubModalModules,
                    (key) => {
                      setHubModalPreviewMod(key);
                      setHubModalModules((prev) =>
                        prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key],
                      );
                    },
                    hubModalPreviewMod,
                  )}
                </div>
              )}

              {hubAppModalAccount.apps?.[hubModalAppId]?.status === 'active' && (
                <div style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="ltps-ah-btn ltps-ah-btn-danger ltps-ah-btn-sm"
                    disabled={busyUid === hubAppModalAccount.uid}
                    onClick={async () => {
                      await handleToggleAppStatus(hubAppModalAccount.uid, hubModalAppId, 'disabled');
                      setHubAppModalAccount(null);
                    }}
                  >
                    停用此人在「{hubModalAppConfig?.shortName || hubModalAppId}」的權限
                  </button>
                </div>
              )}
            </div>
            <div className="ltps-ah-modal-footer">
              <button type="button" className="ltps-ah-btn" onClick={() => setHubAppModalAccount(null)}>取消</button>
              <button
                type="button"
                className="ltps-ah-btn ltps-ah-btn-primary"
                disabled={busyUid === hubAppModalAccount.uid}
                onClick={() => void handleSaveHubAppAccess()}
              >
                儲存權限
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 全校停用二次確認彈窗 */}
      {confirmGlobalDisable && (
        <div className="ltps-ah-modal-backdrop" role="dialog" aria-modal="true" aria-label="確認全校停用">
          <div className="ltps-ah-modal ltps-ah-modal-sm">
            <div className="ltps-ah-modal-header">
              <strong style={{ fontSize: 15, color: 'var(--ltps-ah-danger)' }}>確認執行全校停用？</strong>
              <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={() => setConfirmGlobalDisable(null)}>✕</button>
            </div>
            <div className="ltps-ah-modal-body" style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--ltps-ah-ink-secondary)' }}>
              您即將停用 <strong>{confirmGlobalDisable.name}</strong>（<code>{confirmGlobalDisable.email}</code>）的<strong>全校帳號</strong>：
              <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                <li>此人將無法登入<strong>所有</strong>已接入的校務系統。</li>
                <li>系統將立即撤銷其現有的登入工作階段（Refresh Token）。</li>
                <li>若只需關閉單一系統權限，請改按「指派系統」進行調整。</li>
              </ul>
            </div>
            <div className="ltps-ah-modal-footer">
              <button type="button" className="ltps-ah-btn" onClick={() => setConfirmGlobalDisable(null)}>
                取消
              </button>
              <button
                type="button"
                className="ltps-ah-btn ltps-ah-btn-danger-solid"
                disabled={busyUid === confirmGlobalDisable.uid}
                onClick={async () => {
                  const target = confirmGlobalDisable;
                  setConfirmGlobalDisable(null);
                  await handleToggleGlobalStatus(target.uid, 'disabled');
                }}
              >
                確認全校停用
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
