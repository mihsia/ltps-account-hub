import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sanitizeExternalUrl } from '../../packages/sdk/src/core/constants';
import { CHANGELOG_ENTRIES, CURRENT_APP_DATE, CURRENT_APP_VERSION } from './data/changelog';
import { MANUAL_SECTIONS, MANUAL_UPDATED_DATE, MANUAL_VERIFIED_VERSION } from './data/manual';

const repoRoot = path.resolve(import.meta.dirname, '..', '..');

describe('Account Hub Console 安全性與文件完整性測試', () => {
  it('sanitizeExternalUrl 僅放行 https:// 與本機 localhost，阻擋 javascript:/data: XSS', () => {
    expect(sanitizeExternalUrl('https://campus-patrol.mihsia.workers.dev')).toBe(
      'https://campus-patrol.mihsia.workers.dev/',
    );
    expect(sanitizeExternalUrl('http://localhost:3000/test')).toBe('http://localhost:3000/test');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<svg onload=alert(1)>')).toBeNull();
    expect(sanitizeExternalUrl('http://untrusted.example.com')).toBeNull();
    expect(sanitizeExternalUrl('')).toBeNull();
    expect(sanitizeExternalUrl(null)).toBeNull();
  });

  it('console/public/_headers 包含完整安全與快取標頭', () => {
    const headers = fs.readFileSync(path.join(repoRoot, 'console/public/_headers'), 'utf8');
    expect(headers).toContain('X-Frame-Options: DENY');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(headers).toContain('Permissions-Policy:');
    expect(headers).toContain('Strict-Transport-Security:');
    expect(headers).toContain('Cross-Origin-Opener-Policy: same-origin-allow-popups');
    expect(headers).toContain('/sw.js');
    expect(headers).toContain('Cache-Control: no-cache');
    expect(headers).toContain('Cache-Control: public, max-age=31536000, immutable');
  });

  it('firestore.rules 強制預設全面拒絕且禁止所有用戶端直接寫入', () => {
    const rules = fs.readFileSync(path.join(repoRoot, 'firestore.rules'), 'utf8');
    expect(rules).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
    expect(rules).toContain('match /accounts/{uid}');
    expect(rules).toContain('match /apps/{appId}');
    expect(rules).toContain('match /accountLogs/{logId}');
    const writeFalseMatches = rules.match(/allow write: if false;/g) || [];
    expect(writeFalseMatches.length).toBeGreaterThanOrEqual(3);
  });

  it('前端原始碼不使用 eval / dangerouslySetInnerHTML，且所有 target="_blank" 皆含 noopener', () => {
    const dirs = [
      path.join(repoRoot, 'console/src'),
      path.join(repoRoot, 'packages/sdk/src'),
    ];
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes('.test.')) return [full];
        return [];
      });

    for (const file of dirs.flatMap(walk)) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src, `${file} should not use dangerouslySetInnerHTML`).not.toContain('dangerouslySetInnerHTML');
      expect(src, `${file} should not use eval(`).not.toMatch(/\beval\s*\(/);
      expect(src, `${file} should not use new Function`).not.toContain('new Function');

      const blankMatches = src.match(/<a\b[^>]*target="_blank"[^>]*>/gs) || [];
      for (const tag of blankMatches) {
        expect(tag, `${file} target="_blank" must include rel="noopener ..."`).toMatch(/rel="[^"]*noopener/);
      }
    }
  });

  it('系統日誌版本由新到舊排列且與操作手冊版本同步', () => {
    expect(CHANGELOG_ENTRIES.length).toBeGreaterThanOrEqual(4);
    expect(CHANGELOG_ENTRIES[0].version).toBe(CURRENT_APP_VERSION);
    expect(MANUAL_VERIFIED_VERSION).toBe(CURRENT_APP_VERSION);
    expect(MANUAL_UPDATED_DATE).toBe(CURRENT_APP_DATE);

    const ids = new Set(MANUAL_SECTIONS.map((s) => s.id));
    expect(ids.size).toBe(MANUAL_SECTIONS.length);
  });
});
