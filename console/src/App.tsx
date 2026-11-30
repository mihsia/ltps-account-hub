import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APPS,
  LtpsAuthProvider,
  sanitizeExternalUrl,
  useLtpsAuth,
  type AccountLogEntry,
  type AppDefinition,
} from '../../packages/sdk/src';
import { accountsDb, auth, functions, isFirebaseConfigured } from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import { IosInstallGuideModal, OfflineBanner, PwaUpdatePrompt } from './components/PwaBanners';
import { CURRENT_APP_DATE, CURRENT_APP_VERSION } from './data/changelog';
import './console.css';

const LtpsAccountManager = lazy(() =>
  import('../../packages/sdk/src/react/LtpsAccountManager').then((m) => ({
    default: m.LtpsAccountManager,
  })),
);
const ManualView = lazy(() =>
  import('./components/ManualView').then((m) => ({ default: m.ManualView })),
);
const ChangelogView = lazy(() =>
  import('./components/ChangelogView').then((m) => ({ default: m.ChangelogView })),
);

type HubTab = 'accounts' | 'apps' | 'logs' | 'manual' | 'changelog';

interface SidebarNavItem {
  key: HubTab;
  label: string;
  shortLabel: string;
  soft: string;
  ink: string;
  activeBg: string;
}

interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

function ShieldIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.5L20 5.8V11.4C20 16.6 16.6 20.6 12 22C7.4 20.6 4 16.6 4 11.4V5.8L12 2.5Z"
        stroke="#F5F3EE"
        strokeWidth="1.9"
        strokeLinejoin="round"
        fill="rgba(233,241,238,0.16)"
      />
      <circle cx="12" cy="10" r="2.2" fill="#F5F3EE" />
      <path d="M8.4 16.2C9 14.1 10.3 13.1 12 13.1C13.7 13.1 15 14.1 15.6 16.2" stroke="#F5F3EE" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function NavIcon({ kind }: { kind: HubTab }) {
  if (kind === 'accounts') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (kind === 'apps') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (kind === 'logs') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    );
  }
  if (kind === 'manual') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  );
}

function GoogleLogoSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.38-2.27V6.64H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.36l3.99-3.09z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.64l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z" />
    </svg>
  );
}

function AppRegistryPanel() {
  const { client } = useLtpsAuth();
  const [apps, setApps] = useState<AppDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingApp, setEditingApp] = useState<AppDefinition | null>(null);

  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newShortName, setNewShortName] = useState('');
  const [newTargetProjectId, setNewTargetProjectId] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const openCreateForm = () => {
    setEditingApp(null);
    setNewId('');
    setNewName('');
    setNewShortName('');
    setNewTargetProjectId('');
    setNewUrl('');
    setNewDesc('');
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEditForm = (appDef: AppDefinition) => {
    setEditingApp(appDef);
    setNewId(appDef.id);
    setNewName(appDef.name);
    setNewShortName(appDef.shortName || appDef.name);
    setNewTargetProjectId(appDef.targetProjectId || '');
    setNewUrl(appDef.url || '');
    setNewDesc(appDef.description || '');
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const loadApps = useCallback(async () => {
    if (!client) return;
    setLoading(true);
    setError(null);
    try {
      const res = await client.listApps();
      setApps(res.apps);
    } catch (e) {
      setError(e instanceof Error ? e.message : '載入系統註冊表失敗');
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const handleRegisterApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await client.upsertApp({
        id: newId.trim().toLowerCase(),
        name: newName.trim(),
        shortName: newShortName.trim() || newName.trim(),
        targetProjectId: newTargetProjectId.trim().toLowerCase(),
        description: newDesc.trim(),
        url: newUrl.trim(),
        roles: editingApp?.roles?.length
          ? editingApp.roles
          : [
              { key: 'admin', label: '系統管理員', shortCode: 'a', isAdmin: true, supportsModules: false },
              { key: 'user', label: '一般人員', shortCode: 'u', isAdmin: false, supportsModules: false },
            ],
        modules: editingApp?.modules ?? [],
        accountViewerModules: editingApp?.accountViewerModules ?? [],
      });
      const wasEditing = Boolean(editingApp);
      setEditingApp(null);
      setNewId('');
      setNewName('');
      setNewShortName('');
      setNewTargetProjectId('');
      setNewUrl('');
      setNewDesc('');
      setShowForm(false);
      setSuccess(
        wasEditing
          ? '已更新系統資訊！'
          : '已註冊新系統！現在可直接在帳號管理中為教職員指派此系統權限。',
      );
      await loadApps();
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存系統設定失敗');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApp = async (appDef: AppDefinition) => {
    if (!client) return;
    setDeletingId(appDef.id);
    setError(null);
    setSuccess(null);
    try {
      const res = await client.deleteApp(appDef.id);
      setConfirmDeleteId(null);
      if (editingApp?.id === appDef.id) {
        setEditingApp(null);
        setShowForm(false);
      }
      setSuccess(
        res.cleanedAccounts > 0
          ? `已刪除自訂系統「${appDef.name}（${appDef.id}）」，並同步清理 ${res.cleanedAccounts} 筆教職員帳號上的權限標籤。`
          : `已刪除自訂系統「${appDef.name}（${appDef.id}）」。`,
      );
      await loadApps();
    } catch (err) {
      setError(err instanceof Error ? err.message : '刪除自訂系統失敗');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="ltps-ah-root">
      <div className="ltps-ah-header">
        <div>
          <h1 className="ltps-ah-title">校務系統註冊表</h1>
          <p className="ltps-ah-subtitle">
            註冊新系統代碼（appId）與目標 Firebase 專案 ID 後，前端引入 @ltps/account-sdk 即可實現跨專案單一登入。
          </p>
        </div>
        <div className="ltps-ah-actions">
          <button
            type="button"
            className="ltps-ah-btn ltps-ah-btn-primary"
            onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          >
            {showForm ? '收合表單' : '＋ 註冊新校務系統'}
          </button>
        </div>
      </div>

      {error && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {error}</div>}
      {success && <div className="ltps-ah-banner ltps-ah-banner-ok">✓ {success}</div>}

      {showForm && (
        <div className="ltps-ah-card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 15 }}>
            {editingApp ? `編輯校務系統：${editingApp.name}（${editingApp.id}）` : '新增校務系統'}
          </h2>
          <form onSubmit={(e) => void handleRegisterApp(e)}>
            <div className="ltps-ah-form-grid">
              <div>
                <label className="ltps-ah-label">系統代碼（appId，小寫英數）</label>
                <input
                  className="ltps-ah-input"
                  required
                  disabled={Boolean(editingApp)}
                  placeholder="例如：music"
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                />
              </div>
              <div>
                <label className="ltps-ah-label">系統全名</label>
                <input className="ltps-ah-input" required placeholder="例如：音樂班排課系統" value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
              <div>
                <label className="ltps-ah-label">系統簡稱</label>
                <input className="ltps-ah-input" placeholder="例如：音樂排課" value={newShortName} onChange={(e) => setNewShortName(e.target.value)} />
              </div>
              <div>
                <label className="ltps-ah-label">目標 Firebase 專案 ID</label>
                <input className="ltps-ah-input" required placeholder="例如：music-scheduling" value={newTargetProjectId} onChange={(e) => setNewTargetProjectId(e.target.value)} />
              </div>
              <div>
                <label className="ltps-ah-label">系統網址（選填）</label>
                <input className="ltps-ah-input" placeholder="https://..." value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label className="ltps-ah-label">系統說明（選填）</label>
              <input className="ltps-ah-input" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
            </div>
            <div className="ltps-ah-actions" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="ltps-ah-btn"
                onClick={() => {
                  setShowForm(false);
                  setEditingApp(null);
                }}
              >
                取消
              </button>
              <button type="submit" className="ltps-ah-btn ltps-ah-btn-primary" disabled={saving}>
                {saving ? '儲存中…' : editingApp ? '儲存變更' : '確認註冊'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="ltps-ah-card ltps-ah-empty">載入系統註冊表中…</div>
      ) : (
        <div className="console-app-grid">
          {apps.map((a) => {
            const isBuiltIn = Boolean(DEFAULT_APPS[a.id]);
            const isConfirming = confirmDeleteId === a.id;
            const isDeleting = deletingId === a.id;
            return (
              <article key={a.id} className="console-app-card">
                <div style={{ minWidth: 0 }}>
                  <div className="console-app-card-title">{a.name}</div>
                  <div className="console-app-card-meta">
                    <span className="ltps-ah-badge ltps-ah-badge-neutral">appId: {a.id}</span>
                    {a.targetProjectId && (
                      <span className="ltps-ah-badge ltps-ah-badge-super">專案: {a.targetProjectId}</span>
                    )}
                    {isBuiltIn && (
                      <span className="ltps-ah-badge ltps-ah-badge-neutral">內建核心</span>
                    )}
                  </div>
                </div>

                {a.description && (
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ltps-ah-ink-muted)', lineHeight: 1.6 }}>
                    {a.description}
                  </p>
                )}

                <div className="console-app-card-footer">
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, minWidth: 0 }}>
                    {a.roles.map((r) => (
                      <span key={r.key} className="ltps-ah-badge ltps-ah-badge-accent">
                        {r.label} ({r.key})
                      </span>
                    ))}
                    {a.modules.length > 0 && (
                      <span className="ltps-ah-badge ltps-ah-badge-neutral">
                        {a.modules.length} 個細部模組
                      </span>
                    )}
                  </div>
                  <div className="console-app-card-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="ltps-ah-btn ltps-ah-btn-sm ltps-ah-btn-danger-solid"
                          disabled={isDeleting}
                          onClick={() => void handleDeleteApp(a)}
                        >
                          {isDeleting ? '刪除中…' : '確認刪除'}
                        </button>
                        <button
                          type="button"
                          className="ltps-ah-btn ltps-ah-btn-sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          取消
                        </button>
                      </>
                    ) : (
                      <>
                        {!isBuiltIn && (
                          <button
                            type="button"
                            className="ltps-ah-btn ltps-ah-btn-sm ltps-ah-btn-danger"
                            onClick={() => setConfirmDeleteId(a.id)}
                          >
                            刪除
                          </button>
                        )}
                        <button
                          type="button"
                          className="ltps-ah-btn ltps-ah-btn-sm"
                          onClick={() => openEditForm(a)}
                        >
                          編輯
                        </button>
                        {sanitizeExternalUrl(a.url) && (
                          <a
                            className="ltps-ah-btn ltps-ah-btn-sm ltps-ah-btn-primary"
                            href={sanitizeExternalUrl(a.url) || undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            開啟 ↗
                          </a>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

const LOG_ACTION_LABELS: Record<string, { label: string; tone: string }> = {
  create: { label: '建立帳號', tone: 'ltps-ah-badge-accent' },
  'attach-app': { label: '開通系統權限', tone: 'ltps-ah-badge-accent' },
  update: { label: '更新資料／權限', tone: 'ltps-ah-badge-neutral' },
  'app-disable': { label: '單系統停權', tone: 'ltps-ah-badge-warn' },
  'app-reactivate': { label: '單系統復權', tone: 'ltps-ah-badge-accent' },
  'global-disable': { label: '全校停用', tone: 'ltps-ah-badge-danger' },
  'global-reactivate': { label: '全校復用', tone: 'ltps-ah-badge-accent' },
  'grant-super-admin': { label: '授予校級超管', tone: 'ltps-ah-badge-super' },
  'revoke-super-admin': { label: '移除校級超管', tone: 'ltps-ah-badge-warn' },
  'import-create': { label: '批次匯入建帳', tone: 'ltps-ah-badge-accent' },
  'import-attach-app': { label: '批次匯入開通', tone: 'ltps-ah-badge-accent' },
  'upsert-app': { label: '更新系統註冊表', tone: 'ltps-ah-badge-super' },
  'delete-app': { label: '刪除自訂系統', tone: 'ltps-ah-badge-danger' },
};

function AuditLogsPanel({ appId }: { appId?: string | null }) {
  const { client } = useLtpsAuth();
  const [logs, setLogs] = useState<AccountLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'global' | 'app'>('all');

  useEffect(() => {
    if (!client) return;
    setLoading(true);
    client
      .listLogs({ appId: appId || null, limit: 100 })
      .then((res) => setLogs(res.logs))
      .catch((e) => setError(e instanceof Error ? e.message : '無法讀取稽核紀錄'))
      .finally(() => setLoading(false));
  }, [client, appId]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (scopeFilter === 'global' && log.scope !== 'global') return false;
      if (scopeFilter === 'app' && !log.scope.startsWith('app:')) return false;
      if (!q) return true;
      const label = LOG_ACTION_LABELS[log.action]?.label || log.action;
      return (
        label.toLowerCase().includes(q)
        || (log.targetEmail || '').toLowerCase().includes(q)
        || (log.actorEmail || '').toLowerCase().includes(q)
        || log.scope.toLowerCase().includes(q)
      );
    });
  }, [logs, query, scopeFilter]);

  return (
    <div className="ltps-ah-root">
      <div className="ltps-ah-header">
        <div>
          <h1 className="ltps-ah-title">{appId ? `稽核紀錄（${appId}）` : '跨系統帳號異動稽核紀錄'}</h1>
          <p className="ltps-ah-subtitle">保留最近 100 筆建帳、權限調整、停權與系統註冊操作軌跡。</p>
        </div>
      </div>

      <div className="ltps-ah-toolbar">
        <input
          type="search"
          aria-label="搜尋目標帳號、操作者或動作"
          className="ltps-ah-input ltps-ah-search"
          placeholder="搜尋目標 Email、操作者或動作類型…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="ltps-ah-filter-group">
          {([
            ['all', '全部範圍'],
            ['global', '全校層級'],
            ['app', '單一系統'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`ltps-ah-chip${scopeFilter === key ? ' is-active' : ''}`}
              onClick={() => setScopeFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {error}</div>}
      {loading ? (
        <div className="ltps-ah-card ltps-ah-empty">載入稽核紀錄中…</div>
      ) : filteredLogs.length === 0 ? (
        <div className="ltps-ah-card ltps-ah-empty">尚無符合條件的異動紀錄。</div>
      ) : (
        <div className="ltps-ah-card">
          {filteredLogs.map((log) => {
            const meta = LOG_ACTION_LABELS[log.action] || { label: log.action, tone: 'ltps-ah-badge-neutral' };
            return (
              <div key={log.id} className="ltps-ah-row">
                <div className="ltps-ah-row-main">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <span className={`ltps-ah-badge ${meta.tone}`}>{meta.label}</span>
                    <span className="ltps-ah-badge ltps-ah-badge-neutral">{log.scope}</span>
                    <strong style={{ fontSize: 13.5 }}>{log.targetEmail || '系統設定'}</strong>
                  </div>
                  <div className="console-mono" style={{ fontSize: 12, color: 'var(--ltps-ah-ink-muted)' }}>
                    操作者：{log.actorEmail || log.actorUid} · {new Date(log.createdAt).toLocaleString('zh-TW')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function HubShell() {
  const { user, account, loading, error, isSuperAdmin, loginWithGoogle, logout } = useLtpsAuth();
  const [tab, setTab] = useState<HubTab>('accounts');
  const [selectedAppId, setSelectedAppId] = useState<string>('finance');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const canPromptInstall = !isInstalled && (isInstallable || isIOS);

  const handleInstallClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIosGuide(true);
    }
  };

  const selectTab = (next: HubTab) => {
    setTab(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="console-login-page">
        <div className="console-login-card" style={{ padding: '40px 24px' }}>
          <div className="console-login-shield">
            <ShieldIcon size={30} />
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#707870' }}>正在驗證校級帳號權限…</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <OfflineBanner />
        <div className="console-login-page">
          <div className="console-login-card">
            <div className="console-login-shield">
              <ShieldIcon size={30} />
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 21, fontWeight: 700, letterSpacing: '-0.015em', color: '#1F2421' }}>
              利澤國小校級帳號管理中心
            </h1>
            <p style={{ margin: '0 0 26px', fontSize: 13.5, color: '#707870', lineHeight: 1.65 }}>
              跨校務系統統一 Google 單一登入、雙層管理員分權與安全稽核平台
            </p>
            {!isFirebaseConfigured ? (
              <div className="ltps-ah-banner ltps-ah-banner-error" style={{ textAlign: 'left' }}>
                尚未設定 Firebase 環境變數，請複製 <code>console/.env.example</code> 為 <code>.env</code> 並填入設定值。
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="console-google-btn"
                  onClick={() => void loginWithGoogle().catch(() => {})}
                >
                  <span className="console-google-g">
                    <GoogleLogoSvg />
                  </span>
                  使用 Google 帳號登入
                </button>
                {error && (
                  <div className="ltps-ah-banner ltps-ah-banner-error" style={{ marginTop: 14, textAlign: 'left' }}>
                    ⚠ {error}
                  </div>
                )}
              </>
            )}

            {canPromptInstall && (
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #EEEBE2' }}>
                <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={handleInstallClick}>
                  安裝至桌面／主畫面（PWA）
                </button>
              </div>
            )}
          </div>
        </div>
        <IosInstallGuideModal open={showIosGuide} onClose={() => setShowIosGuide(false)} />
      </>
    );
  }

  const adminAppIds = Object.entries(account?.apps || {})
    .filter(([, access]) => access.status === 'active' && access.role === 'admin')
    .map(([aid]) => aid);

  const effectiveAppId = adminAppIds.includes(selectedAppId) ? selectedAppId : adminAppIds[0];
  const displayName = account?.name || user.displayName || user.email || '教職員';
  const avatarInitial = displayName.trim().slice(0, 1).toUpperCase();

  // 對齊利澤校務系統（附圖三）之分組多彩圓角圖示側邊選單
  const navGroups: SidebarNavGroup[] = isSuperAdmin
    ? [
        {
          label: '帳號管理',
          items: [
            { key: 'accounts', label: '全校教職員與權限', shortLabel: '人員', soft: '#E3F2EE', ink: '#1E5C4B', activeBg: '#E6F2EE' },
          ],
        },
        {
          label: '系統與安全',
          items: [
            { key: 'apps', label: '系統註冊表管理', shortLabel: '系統', soft: '#EEEAF8', ink: '#513782', activeBg: '#F1EDF9' },
            { key: 'logs', label: '跨系統稽核紀錄', shortLabel: '稽核', soft: '#FBEAE6', ink: '#A8422E', activeBg: '#FCEEEB' },
          ],
        },
        {
          label: '說明與紀錄',
          items: [
            { key: 'manual', label: '操作手冊', shortLabel: '手冊', soft: '#E3F2EE', ink: '#1C5C4E', activeBg: '#E7F3F0' },
            { key: 'changelog', label: '系統日誌', shortLabel: '日誌', soft: '#ECEAE4', ink: '#4B4E4A', activeBg: '#EFECE6' },
          ],
        },
      ]
    : [
        {
          label: '帳號管理',
          items: [
            {
              key: 'accounts',
              label: adminAppIds.length > 0 ? '所屬系統帳號管理' : '我的校務權限',
              shortLabel: '帳號',
              soft: '#E3F2EE',
              ink: '#1E5C4B',
              activeBg: '#E6F2EE',
            },
          ],
        },
        {
          label: '說明與紀錄',
          items: [
            { key: 'manual', label: '操作手冊', shortLabel: '手冊', soft: '#E3F2EE', ink: '#1C5C4E', activeBg: '#E7F3F0' },
            { key: 'changelog', label: '系統日誌', shortLabel: '日誌', soft: '#ECEAE4', ink: '#4B4E4A', activeBg: '#EFECE6' },
          ],
        },
      ];

  const flatNavItems = navGroups.flatMap((g) => g.items);

  return (
    <div className="console-app">
      <OfflineBanner />

      {/* 頂部標題列 */}
      <header className="console-topbar">
        <div className="console-topbar-left">
          <button
            type="button"
            className="console-menu-btn"
            aria-label="開啟選單"
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
          <span className="console-brand-mark">
            <ShieldIcon size={20} />
          </span>
          <span className="console-topbar-title">利澤國小校級帳號管理中心</span>
        </div>

        <div className="console-topbar-right">
          {canPromptInstall && (
            <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={handleInstallClick}>
              ＋ 安裝 App
            </button>
          )}
          <div className="console-topbar-user">
            <span className="console-user-avatar">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
              ) : (
                avatarInitial
              )}
            </span>
            <span className="console-user-label">{displayName}</span>
            {isSuperAdmin && (
              <span className="ltps-ah-badge ltps-ah-badge-super">校級超管</span>
            )}
          </div>
          <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={() => void logout()}>
            登出
          </button>
        </div>
      </header>

      <div className="console-body">
        <div
          className={`console-drawer-backdrop${drawerOpen ? ' is-open' : ''}`}
          onClick={() => setDrawerOpen(false)}
        />

        {/* 左側多彩圓角圖示側邊欄 */}
        <aside className={`console-sidebar${drawerOpen ? ' is-open' : ''}`} aria-label="主導覽列">
          <div className="console-sidebar-scroll">
            {navGroups.map((group) => (
              <div key={group.label} className="console-nav-group">
                <div className="console-nav-group-label">{group.label}</div>
                <div className="console-nav-list">
                  {group.items.map((item) => {
                    const active = tab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`console-nav-item${active ? ' is-active' : ''}`}
                        style={{
                          '--nav-soft': item.soft,
                          '--nav-ink': item.ink,
                          '--nav-active-bg': item.activeBg,
                        } as React.CSSProperties}
                        onClick={() => selectTab(item.key)}
                      >
                        <span className="console-nav-chip">
                          <NavIcon kind={item.key} />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="console-sidebar-version console-mono">
            系統版本 {CURRENT_APP_VERSION} · {CURRENT_APP_DATE}
          </div>
        </aside>

        {/* 主內容區 */}
        <div className="console-content-wrap">
          <main className="console-main">
            <Suspense fallback={<div className="ltps-ah-card ltps-ah-empty">正在載入功能模組…</div>}>
            {tab === 'manual' && <ManualView onNavigateChangelog={() => selectTab('changelog')} />}
            {tab === 'changelog' && <ChangelogView />}

            {tab === 'apps' && isSuperAdmin && <AppRegistryPanel />}
            {tab === 'logs' && isSuperAdmin && <AuditLogsPanel />}

            {tab === 'accounts' && (
              isSuperAdmin ? (
                <LtpsAccountManager mode="hub" functions={functions} currentUid={user.uid} />
              ) : adminAppIds.length > 0 && effectiveAppId ? (
                <>
                  {adminAppIds.length > 1 && (
                    <div className="ltps-ah-dept-bar">
                      {adminAppIds.map((aid) => (
                        <button
                          key={aid}
                          type="button"
                          className={`ltps-ah-chip${effectiveAppId === aid ? ' is-active' : ''}`}
                          onClick={() => setSelectedAppId(aid)}
                        >
                          {DEFAULT_APPS[aid]?.shortName || aid}
                        </button>
                      ))}
                    </div>
                  )}
                  <LtpsAccountManager mode="app" appId={effectiveAppId} functions={functions} currentUid={user.uid} />
                </>
              ) : (
                <div className="ltps-ah-card" style={{ padding: 24 }}>
                  <h1 className="ltps-ah-title" style={{ marginBottom: 8 }}>我的校務系統權限</h1>
                  <p className="ltps-ah-subtitle" style={{ marginBottom: 18 }}>
                    您的帳號目前為一般教職員使用身分，以下為已開通之校務系統：
                  </p>
                  <div className="console-app-grid">
                    {Object.entries(account?.apps || {})
                      .filter(([, access]) => access.status === 'active')
                      .map(([aid, access]) => {
                        const def = DEFAULT_APPS[aid];
                        const safeUrl = sanitizeExternalUrl(def?.url);
                        return (
                          <div key={aid} className="console-app-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong>{def?.name || aid}</strong>
                              <span className="ltps-ah-badge ltps-ah-badge-accent">{access.role}</span>
                            </div>
                            {safeUrl && (
                              <a
                                className="ltps-ah-btn ltps-ah-btn-sm"
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ alignSelf: 'flex-start' }}
                              >
                                開啟系統 ↗
                              </a>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )
            )}
            </Suspense>
          </main>

          {/* 行動端底部導航列 */}
          <nav className="console-bottom-nav" aria-label="行動端主導覽">
            {flatNavItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`console-bottom-tab${tab === item.key ? ' is-active' : ''}`}
                onClick={() => selectTab(item.key)}
              >
                <NavIcon kind={item.key} />
                <span>{item.shortLabel}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      <IosInstallGuideModal open={showIosGuide} onClose={() => setShowIosGuide(false)} />
    </div>
  );
}

export default function App() {
  return (
    <LtpsAuthProvider auth={auth} functions={functions} accountsDb={accountsDb} isConfigured={isFirebaseConfigured}>
      <PwaUpdatePrompt />
      <HubShell />
    </LtpsAuthProvider>
  );
}
