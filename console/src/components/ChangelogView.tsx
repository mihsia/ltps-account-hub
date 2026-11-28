import React, { useMemo, useState } from 'react';
import {
  CHANGELOG_CATEGORY_LABELS,
  CHANGELOG_ENTRIES,
  CURRENT_APP_DATE,
  CURRENT_APP_VERSION,
  type ChangelogCategory,
} from '../data/changelog';

const CARD_PALETTES = [
  { bg: '#FDF6EC', border: '#EFE3D1' },
  { bg: '#F5F1FA', border: '#E7E0F2' },
  { bg: '#EEF7F4', border: '#DCECE6' },
  { bg: '#FCF1F1', border: '#F2DFDF' },
  { bg: '#F4F6EE', border: '#E3E8D8' },
];

export function ChangelogView() {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ChangelogCategory>('ALL');
  const [keyword, setKeyword] = useState('');

  const filteredEntries = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return CHANGELOG_ENTRIES.filter((entry) => {
      if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const inHighlights = entry.highlights.some((h) => h.toLowerCase().includes(q));
      return (
        entry.version.toLowerCase().includes(q)
        || entry.date.includes(q)
        || entry.title.toLowerCase().includes(q)
        || entry.summary.toLowerCase().includes(q)
        || inHighlights
      );
    });
  }, [categoryFilter, keyword]);

  return (
    <div className="ltps-ah-root console-doc-page">
      <header className="console-doc-header">
        <div className="console-doc-eyebrow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M12 7v5l4 2" />
          </svg>
          <span>版本演進紀錄</span>
        </div>
        <h1 className="console-doc-title">系統日誌</h1>
        <p className="console-doc-subtitle">
          目前系統版本 <strong className="console-mono" style={{ color: '#1E5C4B' }}>{CURRENT_APP_VERSION}</strong>
          {' '}· 更新日期 <span className="console-mono">{CURRENT_APP_DATE}</span>
          {' '}· 共收錄 <strong className="console-mono" style={{ color: '#1F2421' }}>{CHANGELOG_ENTRIES.length}</strong> 筆由新到舊版本紀錄
        </p>
      </header>

      <div className="console-changelog-toolbar">
        <div className="console-segmented" role="tablist" aria-label="日誌類別篩選">
          {(['ALL', 'feature', 'fix', 'perf', 'infra'] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                className={`console-segmented-btn${active ? ' is-active' : ''}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat === 'ALL' ? '全部紀錄' : CHANGELOG_CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="console-changelog-search">
          <input
            type="search"
            aria-label="搜尋版本號、功能或關鍵字"
            className="ltps-ah-input"
            placeholder="搜尋版本號、功能或關鍵字..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="ltps-ah-card ltps-ah-empty">找不到符合條件的系統日誌紀錄</div>
      ) : (
        <div className="console-changelog-list">
          {filteredEntries.map((entry, index) => {
            const palette = CARD_PALETTES[index % CARD_PALETTES.length];
            const isLatest = index === 0 && categoryFilter === 'ALL' && !keyword.trim();
            return (
              <article
                key={entry.version}
                className="console-changelog-card"
                style={{ background: palette.bg, borderColor: palette.border }}
              >
                <div className="console-changelog-badge-col">
                  <span className="console-version-pill console-mono">{entry.version}</span>
                  <span className="console-cat-pill">{CHANGELOG_CATEGORY_LABELS[entry.category]}</span>
                </div>

                <div className="console-changelog-body">
                  <div className="console-changelog-meta">
                    <span className="console-mono">{entry.date}</span>
                    {isLatest && <span className="console-latest-pill">最新版本</span>}
                  </div>
                  <h2 className="console-changelog-heading">{entry.title}</h2>
                  <p className="console-changelog-summary">{entry.summary}</p>
                  {entry.highlights.length > 0 && (
                    <ul className="console-changelog-highlights">
                      {entry.highlights.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
