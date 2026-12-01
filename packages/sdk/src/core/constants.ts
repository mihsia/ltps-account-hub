import type { AppDefinition } from './types';

export const HUB_PROJECT_ID = 'ltps-account-hub';
export const ACCOUNTS_DATABASE_ID = '(default)';
export const DEFAULT_HUB_URL = 'https://ltps-account-hub.mihsia.workers.dev';
export const DEFAULT_EMAIL_DOMAIN = '@tmail.ilc.edu.tw';
export const EMAIL_DOMAIN_OPTIONS = ['tmail.ilc.edu.tw', 'gmail.com'] as const;

/**
 * 僅允許安全的外部連結協定（https:// 或本機開發用 http://localhost），
 * 阻擋 javascript:、data: 等潛在 XSS 危險協定。
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    return isHttps || isLocalHttp ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const VALID_DEPTS = [
  '校長室',
  '教務處',
  '學務處',
  '總務處',
  '人事室',
  '會計室',
  '輔導室',
  '幼兒園',
  '其他',
] as const;

export const DEFAULT_APPS: Record<string, AppDefinition> = {
  finance: {
    id: 'finance',
    name: '利澤國小基金預算管理系統',
    shortName: '財務預算',
    description: '年度校務基本資料、歲入歲出、預算書表與議會報表填報系統',
    url: 'https://ltps-finance-budget.mihsia.workers.dev',
    targetProjectId: 'ltps-finance-budget',
    accountViewerModules: ['settings'],
    roles: [
      { key: 'admin', label: '管理者', shortCode: 'a', isAdmin: true, supportsModules: false },
      { key: 'editor', label: '填報人員', shortCode: 'e', isAdmin: false, supportsModules: true },
    ],
    modules: [
      { key: 'basic', shortCode: 'bs', label: '基本資料', desc: '班級數、學生人數、教師人力等學校基本統計資料' },
      { key: 'specialNeeds', shortCode: 'sn', label: '特生統計', desc: '原住民、新住民、低收入戶、身障生、單親生等統計人數' },
      { key: 'budget', shortCode: 'bg', label: '歲入歲出', desc: '年度歲入歲出預算與決算金額、差異原因說明' },
      { key: 'library', shortCode: 'lb', label: '圖書藏書', desc: '圖書館藏書量統計' },
      { key: 'language', shortCode: 'lg', label: '族語開班', desc: '本土語言（閩南語、客語）及原住民族語開班班級數與學生人數' },
      { key: 'languageCert', shortCode: 'lc', label: '族語認證', desc: '師資與學生族語能力認證統計、通過名冊登錄' },
      { key: 'awards', shortCode: 'aw', label: '獲獎紀錄', desc: '記錄學生與學校各項競賽獲獎資訊' },
      { key: 'club', shortCode: 'cl', label: '課後社團', desc: '課後社團開設班別與人數' },
      { key: 'careSupport', shortCode: 'cs', label: '課照學扶', desc: '課後照顧、學習扶助等開班情況與人數' },
      { key: 'land', shortCode: 'ld', label: '校地概況', desc: '校地總面積（公頃）與各地號公告現值資訊' },
      { key: 'building', shortCode: 'bd', label: '校舍概況', desc: '校舍建築物樓層、樓地板面積、興建年度與耐震能力現況' },
      { key: 'inquiry', shortCode: 'iq', label: '質詢答詢', desc: '議員質詢與學校答詢內容存檔' },
      { key: 'budgetbook', shortCode: 'bb', label: '預算書表', desc: '基金來源與用途明細表，含預算書 PDF 上傳' },
      { key: 'report', shortCode: 'rp', label: '報表匯出', desc: '產出並匯出議會報表（PDF／Excel）' },
      { key: 'archive', shortCode: 'ar', label: '歷史歸檔', desc: '查閱歷年資料歸檔' },
      { key: 'settings', shortCode: 'st', label: '帳號管理', desc: '檢視系統帳號與權限（異動需具管理者身分）' },
    ],
  },
  board: {
    id: 'board',
    name: '校長儀表板',
    shortName: '校長儀表板',
    description: '校務即時彙整統計儀表板（/board）',
    url: 'https://ltps-finance-budget.mihsia.workers.dev/board',
    targetProjectId: 'ltps-finance-budget',
    accountViewerModules: [],
    roles: [
      { key: 'admin', label: '管理者', shortCode: 'a', isAdmin: true, supportsModules: false },
      { key: 'viewer', label: '檢視人員', shortCode: 'v', isAdmin: false, supportsModules: false },
    ],
    modules: [],
  },
  patrol: {
    id: 'patrol',
    name: '利澤國小教學巡堂系統',
    shortName: '校園巡堂',
    description: '課表管理、日常巡堂紀錄、缺曠與校園事件通報',
    url: 'https://campus-patrol.mihsia.workers.dev',
    targetProjectId: 'ltps-campus-patrol-73d3d',
    accountViewerModules: [],
    roles: [
      { key: 'admin', label: '系統管理員', shortCode: 'a', isAdmin: true, supportsModules: false },
      { key: 'user', label: '巡堂人員', shortCode: 'u', isAdmin: false, supportsModules: false },
    ],
    modules: [],
  },
  portal: {
    id: 'portal',
    name: 'LTPS 系統入口',
    shortName: '系統入口',
    description: '利澤國小校務系統統一入口儀表板、系統公告與操作手冊',
    url: 'https://ltps-portal.mihsia.workers.dev',
    targetProjectId: 'ltps-portal',
    accountViewerModules: [],
    roles: [
      { key: 'admin', label: '入口管理員', shortCode: 'a', isAdmin: true, supportsModules: false },
      { key: 'user', label: '教職員', shortCode: 'u', isAdmin: false, supportsModules: false },
    ],
    modules: [],
  },
};
