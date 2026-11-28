import React, { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_APPS,
  LtpsAccountManager,
  LtpsAuthProvider,
  useLtpsAuth,
  type AccountLogEntry,
  type AppDefinition,
} from '../../packages/sdk/src';
import { accountsDb, auth, functions, isFirebaseConfigured } from './firebase';

type HubTab = 'accounts' | 'apps' | 'logs';

function AppRegistryPanel() {
  const { client } = useLtpsAuth();
  const [apps, setApps] = useState<AppDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newShortName, setNewShortName] = useState('');
  const [newTargetProjectId, setNewTargetProjectId] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving] = useState(false);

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
        roles: [
          { key: 'admin', label: '系統管理員', shortCode: 'a', isAdmin: true, supportsModules: false },
          { key: 'user', label: '一般人員', shortCode: 'u', isAdmin: false, supportsModules: false },
        ],
        modules: [],
        accountViewerModules: [],
      });
      setNewId('');
      setNewName('');
      setNewShortName('');
      setNewTargetProjectId('');
      setNewUrl('');
      setNewDesc('');
      setSuccess('已註冊新系統！現在可直接在帳號管理中為教職員指派此系統權限。');
      await loadApps();
    } catch (err) {
      setError(err instanceof Error ? err.message : '註冊系統失敗');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ltps-ah-root">
      <div className="ltps-ah-header">
        <div>
          <h2 className="ltps-ah-title">校務系統註冊表</h2>
          <p className="ltps-ah-subtitle">
            未來開發新系統時，只要在此註冊系統代碼（appId）與目標 Firebase 專案 ID，即可透過 @ltps/account-sdk 跨專案單一登入。
          </p>
        </div>
      </div>

      {error && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {error}</div>}
      {success && <div className="ltps-ah-banner ltps-ah-banner-ok">✓ {success}</div>}

      <div className="ltps-ah-card" style={{ padding: 16 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>快速註冊新校務系統</h3>
        <form onSubmit={(e) => void handleRegisterApp(e)}>
          <div className="ltps-ah-form-grid">
            <div>
              <label className="ltps-ah-label">系統代碼（appId，小寫英數）</label>
              <input className="ltps-ah-input" required placeholder="例如：music" value={newId} onChange={(e) => setNewId(e.target.value)} />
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
          <div style={{ marginBottom: 12 }}>
            <label className="ltps-ah-label">說明（選填）</label>
            <input className="ltps-ah-input" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
          </div>
          <button type="submit" className="ltps-ah-btn ltps-ah-btn-primary" disabled={saving}>
            {saving ? '註冊中…' : '註冊系統'}
          </button>
        </form>
      </div>

      {loading ? (
        <div className="ltps-ah-card ltps-ah-empty">載入中…</div>
      ) : (
        apps.map((a) => (
          <div key={a.id} className="ltps-ah-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong style={{ fontSize: 15 }}>{a.name}</strong>{' '}
                <span className="ltps-ah-badge ltps-ah-badge-neutral">{a.id}</span>
                {a.description && (
                  <div style={{ fontSize: 12.5, color: 'var(--ltps-ah-ink-muted)', marginTop: 4 }}>{a.description}</div>
                )}
              </div>
              {a.url && (
                <a className="ltps-ah-btn ltps-ah-btn-sm" href={a.url} target="_blank" rel="noreferrer">
                  開啟系統 ↗
                </a>
              )}
            </div>
            <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {a.roles.map((r) => (
                <span key={r.key} className="ltps-ah-badge ltps-ah-badge-accent">
                  角色：{r.label} ({r.key}/{r.shortCode})
                </span>
              ))}
              {a.modules.length > 0 && (
                <span className="ltps-ah-badge ltps-ah-badge-neutral">
                  含 {a.modules.length} 個細部模組
                </span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function AuditLogsPanel({ appId }: { appId?: string | null }) {
  const { client } = useLtpsAuth();
  const [logs, setLogs] = useState<AccountLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!client) return;
    setLoading(true);
    client
      .listLogs({ appId: appId || null, limit: 80 })
      .then((res) => setLogs(res.logs))
      .catch((e) => setError(e instanceof Error ? e.message : '無法讀取稽核紀錄'))
      .finally(() => setLoading(false));
  }, [client, appId]);

  const actionLabel: Record<string, string> = {
    create: '建立帳號',
    'attach-app': '開通系統權限',
    update: '更新資料／權限',
    'app-disable': '單系統停權',
    'app-reactivate': '單系統復權',
    'global-disable': '全校停用',
    'global-reactivate': '全校復用',
    'grant-super-admin': '授予校級超管',
    'revoke-super-admin': '移除校級超管',
    'import-create': '批次匯入建帳',
    'import-attach-app': '批次匯入開通',
    'upsert-app': '更新系統註冊表',
  };

  return (
    <div className="ltps-ah-root">
      <div className="ltps-ah-header">
        <div>
          <h2 className="ltps-ah-title">{appId ? `稽核紀錄（${appId}）` : '全校帳號異動稽核紀錄'}</h2>
          <p className="ltps-ah-subtitle">保留最近 80 筆新增、權限變更、停權與系統註冊紀錄。</p>
        </div>
      </div>
      {error && <div className="ltps-ah-banner ltps-ah-banner-error">⚠ {error}</div>}
      {loading ? (
        <div className="ltps-ah-card ltps-ah-empty">載入稽核紀錄中…</div>
      ) : logs.length === 0 ? (
        <div className="ltps-ah-card ltps-ah-empty">尚無異動紀錄。</div>
      ) : (
        <div className="ltps-ah-card">
          {logs.map((log) => (
            <div key={log.id} className="ltps-ah-row">
              <div className="ltps-ah-row-main">
                <div>
                  <span className="ltps-ah-badge ltps-ah-badge-accent" style={{ marginRight: 8 }}>
                    {actionLabel[log.action] || log.action}
                  </span>
                  <span className="ltps-ah-badge ltps-ah-badge-neutral" style={{ marginRight: 8 }}>
                    {log.scope}
                  </span>
                  <strong style={{ fontSize: 13 }}>{log.targetEmail || '系統設定'}</strong>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ltps-ah-ink-muted)' }}>
                  操作者：{log.actorEmail || log.actorUid} · {new Date(log.createdAt).toLocaleString('zh-TW')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HubShell() {
  const { user, account, loading, error, isSuperAdmin, loginWithGoogle, logout } = useLtpsAuth();
  const [tab, setTab] = useState<HubTab>('accounts');
  const [selectedAppId, setSelectedAppId] = useState<string>('finance');

  if (loading) {
    return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#767D76' }}>正在驗證校級帳號…</div>;
  }

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="ltps-ah-card" style={{ width: 'min(420px, 100%)', padding: 28 }}>
          <h1 style={{ margin: '0 0 8px', fontSize: 20, textAlign: 'center' }}>利澤國小校級帳號管理中心</h1>
          <p style={{ margin: '0 0 22px', fontSize: 13, color: '#767D76', textAlign: 'center', lineHeight: 1.6 }}>
            統一管理校務系統教職員帳號與跨系統存取權限
          </p>
          {!isFirebaseConfigured ? (
            <div className="ltps-ah-banner ltps-ah-banner-error">
              尚未設定 Firebase 環境變數，請複製 <code>console/.env.example</code> 為 <code>.env</code> 並填入設定值。
            </div>
          ) : (
            <>
              <button
                type="button"
                className="ltps-ah-btn ltps-ah-btn-primary"
                style={{ width: '100%', padding: '12px 16px' }}
                onClick={() => void loginWithGoogle().catch(() => {})}
              >
                使用 Google 帳號登入
              </button>
              {error && <div className="ltps-ah-banner ltps-ah-banner-error" style={{ marginTop: 12 }}>⚠ {error}</div>}
            </>
          )}
        </div>
      </div>
    );
  }

  const adminAppIds = Object.entries(account?.apps || {})
    .filter(([, access]) => access.status === 'active' && access.role === 'admin')
    .map(([aid]) => aid);

  const effectiveAppId = adminAppIds.includes(selectedAppId) ? selectedAppId : adminAppIds[0];

  return (
    <div style={{ minHeight: '100vh', background: '#F5F3EE' }}>
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E3DFD3', padding: '12px 20px' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <strong style={{ fontSize: 16, color: '#1F5F52' }}>利澤國小｜校級帳號管理中心</strong>
            {isSuperAdmin && <span className="ltps-ah-badge ltps-ah-badge-super">校級超級管理員</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, color: '#454B45' }}>
              {account?.name || user.displayName}（{user.email}）
            </span>
            <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={() => void logout()}>
              登出
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '20px 16px 48px' }}>
        {isSuperAdmin ? (
          <>
            <div className="ltps-ah-filter-group" style={{ marginBottom: 18 }}>
              <button type="button" className={`ltps-ah-chip${tab === 'accounts' ? ' is-active' : ''}`} onClick={() => setTab('accounts')}>
                全校教職員與權限
              </button>
              <button type="button" className={`ltps-ah-chip${tab === 'apps' ? ' is-active' : ''}`} onClick={() => setTab('apps')}>
                系統註冊表管理
              </button>
              <button type="button" className={`ltps-ah-chip${tab === 'logs' ? ' is-active' : ''}`} onClick={() => setTab('logs')}>
                跨系統稽核紀錄
              </button>
            </div>
            {tab === 'accounts' && <LtpsAccountManager mode="hub" functions={functions} currentUid={user.uid} />}
            {tab === 'apps' && <AppRegistryPanel />}
            {tab === 'logs' && <AuditLogsPanel />}
          </>
        ) : adminAppIds.length > 0 && effectiveAppId ? (
          <>
            <div className="ltps-ah-filter-group" style={{ marginBottom: 16 }}>
              {adminAppIds.map((aid) => (
                <button
                  key={aid}
                  type="button"
                  className={`ltps-ah-chip${effectiveAppId === aid ? ' is-active' : ''}`}
                  onClick={() => setSelectedAppId(aid)}
                >
                  管理：{DEFAULT_APPS[aid]?.shortName || aid}
                </button>
              ))}
            </div>
            <LtpsAccountManager mode="app" appId={effectiveAppId} functions={functions} currentUid={user.uid} />
          </>
        ) : (
          <div className="ltps-ah-card" style={{ padding: 24 }}>
            <h2 className="ltps-ah-title" style={{ marginBottom: 8 }}>我的校務系統權限</h2>
            <p className="ltps-ah-subtitle" style={{ marginBottom: 16 }}>
              您的帳號目前為一般使用身分（無管理員權限），以下為已開通之校務系統：
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Object.entries(account?.apps || {})
                .filter(([, access]) => access.status === 'active')
                .map(([aid, access]) => (
                  <span key={aid} className="ltps-ah-badge ltps-ah-badge-accent">
                    {DEFAULT_APPS[aid]?.name || aid}（{access.role}）
                  </span>
                ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LtpsAuthProvider auth={auth} functions={functions} accountsDb={accountsDb} isConfigured={isFirebaseConfigured}>
      <HubShell />
    </LtpsAuthProvider>
  );
}
