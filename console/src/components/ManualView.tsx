import React from 'react';
import { CURRENT_APP_DATE, CURRENT_APP_VERSION } from '../data/changelog';
import {
  MANUAL_SECTIONS,
  MANUAL_UPDATED_DATE,
  MANUAL_VERIFIED_VERSION,
} from '../data/manual';

interface ManualViewProps {
  onNavigateChangelog: () => void;
}

export function ManualView({ onNavigateChangelog }: ManualViewProps) {
  const isOutdated = MANUAL_VERIFIED_VERSION !== CURRENT_APP_VERSION;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(`manual-section-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div id="manual-top" className="ltps-ah-root console-doc-page">
      <header className="console-doc-header">
        <h1 className="console-doc-title">操作手冊</h1>
        <p className="console-doc-subtitle console-mono">
          利澤國小校級帳號管理中心 · 適用系統版本 {CURRENT_APP_VERSION} · {CURRENT_APP_DATE}
        </p>
      </header>

      <div className={`console-sync-banner${isOutdated ? ' is-warn' : ''}`}>
        <span aria-hidden="true">{isOutdated ? '⚠' : '✓'}</span>
        <p style={{ margin: 0 }}>
          {isOutdated ? (
            <>
              本手冊最後確認對應版本為 <strong className="console-mono">{MANUAL_VERIFIED_VERSION}</strong>，系統目前已更新至{' '}
              <strong className="console-mono">{CURRENT_APP_VERSION}</strong>，部分新功能請一併參考「
              <button type="button" className="console-inline-link" onClick={onNavigateChangelog}>系統日誌</button>
              」。
            </>
          ) : (
            <>
              本手冊內容已與最新系統版本 <strong className="console-mono">{MANUAL_VERIFIED_VERSION}</strong>（
              <span className="console-mono">{MANUAL_UPDATED_DATE}</span>）同步確認。欲查看歷次新增功能與修正明細，請參考左側選單的「
              <button type="button" className="console-inline-link" onClick={onNavigateChangelog}>系統日誌</button>
              」。
            </>
          )}
        </p>
      </div>

      <div className="no-print ltps-ah-actions" style={{ marginBottom: 20 }}>
        <button type="button" className="ltps-ah-btn ltps-ah-btn-primary" onClick={() => window.print()}>
          下載 ／ 列印 PDF 手冊
        </button>
        <button type="button" className="ltps-ah-btn" onClick={onNavigateChangelog}>
          檢視系統日誌
        </button>
      </div>

      <nav className="console-toc-card" aria-label="操作手冊目錄">
        <h2 className="console-toc-title">目錄</h2>
        <ul className="console-toc-list">
          {MANUAL_SECTIONS.map((sec) => (
            <li key={sec.id} className="console-toc-item">
              <button type="button" className="console-toc-link" onClick={() => scrollToSection(sec.id)}>
                {sec.title}
              </button>
              {sec.adminOnly && <span className="console-admin-tag">超管專屬</span>}
            </li>
          ))}
        </ul>
      </nav>

      <div className="console-manual-sections">
        {MANUAL_SECTIONS.map((sec) => (
          <section key={sec.id} id={`manual-section-${sec.id}`} className="console-manual-section">
            <div className="console-manual-section-head">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <h2 className="console-manual-section-title">{sec.title}</h2>
                {sec.adminOnly && <span className="console-admin-tag">超管專屬</span>}
              </div>
              <button
                type="button"
                className="no-print ltps-ah-btn ltps-ah-btn-ghost"
                onClick={() => document.getElementById('manual-top')?.scrollIntoView({ behavior: 'smooth' })}
              >
                ↑ 回到目錄
              </button>
            </div>

            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="console-manual-p">{p}</p>
            ))}

            {sec.steps && sec.steps.length > 0 && (
              <ol className="console-manual-steps">
                {sec.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            )}

            {sec.table && (
              <div className="console-manual-table-wrap">
                <table className="console-manual-table">
                  <thead>
                    <tr>
                      {sec.table.headers.map((h) => <th key={h}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {sec.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className={cIdx === 0 ? 'is-strong' : ''}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sec.tips && sec.tips.length > 0 && (
              <div className="console-manual-tips">
                <div className="console-manual-tips-title">操作小提醒</div>
                <ul>
                  {sec.tips.map((tip, idx) => <li key={idx}>{tip}</li>)}
                </ul>
              </div>
            )}

            {sec.id === 'changelog' && (
              <div className="no-print" style={{ marginTop: 10 }}>
                <button type="button" className="ltps-ah-btn ltps-ah-btn-sm" onClick={onNavigateChangelog}>
                  立即前往系統日誌 →
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
