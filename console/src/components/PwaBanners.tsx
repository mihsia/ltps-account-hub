import React, { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function PwaUpdatePrompt() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateSW, setUpdateSW] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const update = registerSW({
      onNeedRefresh() {
        setNeedRefresh(true);
      },
    });
    setUpdateSW(() => update);
  }, []);

  if (!needRefresh) return null;

  return (
    <div className="console-pwa-toast" role="status" aria-live="polite">
      <span>有新版本可用</span>
      <button
        type="button"
        className="console-pwa-toast-btn"
        onClick={() => void updateSW?.(true)}
      >
        立即更新
      </button>
    </div>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="console-offline-bar" role="status">
      目前處於離線狀態：請恢復網路連線後再進行帳號與權限異動。
    </div>
  );
}

export function IosInstallGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div className="ltps-ah-modal-backdrop" role="dialog" aria-modal="true" aria-label="安裝到主畫面說明">
      <div className="ltps-ah-modal ltps-ah-modal-sm">
        <div className="ltps-ah-modal-header">
          <strong style={{ fontSize: 15 }}>安裝至 iPhone / iPad 主畫面</strong>
          <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="ltps-ah-modal-body" style={{ fontSize: 13.5, lineHeight: 1.8, color: 'var(--ltps-ah-ink-secondary)' }}>
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            <li>請確認使用 <strong>Safari</strong> 瀏覽器開啟本頁。</li>
            <li>點選畫面下方工具列的 <strong>「分享」</strong> 按鈕（方框向上箭頭）。</li>
            <li>向下滑動選單，點選 <strong>「加入主畫面」</strong>。</li>
            <li>點選右上角 <strong>「新增」</strong>，即可像原生 App 一樣從桌面快速開啟！</li>
          </ol>
        </div>
        <div className="ltps-ah-modal-footer">
          <button type="button" className="ltps-ah-btn ltps-ah-btn-primary" onClick={onClose}>
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
