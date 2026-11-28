import { DEFAULT_EMAIL_DOMAIN, VALID_DEPTS } from './constants';
import type { AppDefinition, ImportRowInput } from './types';

export const ACCOUNT_IMPORT_HEADERS = ['姓名', '帳號', '處室', '職稱', '權限', '負責模組'] as const;

const HEADER_TO_FIELD: Record<string, keyof ImportRowInput> = {
  姓名: 'name',
  帳號: 'account',
  Email: 'account',
  email: 'account',
  處室: 'dept',
  職稱: 'jobTitle',
  權限: 'role',
  角色: 'role',
  負責模組: 'modules',
};

function cellText(value: unknown): string {
  if (value == null) return '';
  return String(value).trim();
}

export interface XlsxLike {
  utils: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    book_new: () => any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    aoa_to_sheet: (data: any[][]) => Record<string, any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    book_append_sheet: (wb: any, ws: any, name: string) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sheet_to_json: <T = any[]>(ws: any, opts?: Record<string, any>) => T[];
  };
}

export function buildAccountImportWorkbook(appConfig: AppDefinition, XLSX: XlsxLike): unknown {
  const wb = XLSX.utils.book_new();
  const hasModules = (appConfig.modules || []).length > 0;
  const adminRole = appConfig.roles.find((r) => r.isAdmin) || appConfig.roles[0];
  const nonAdminRole = appConfig.roles.find((r) => !r.isAdmin) || appConfig.roles[0];

  const headers = hasModules
    ? ['姓名', '帳號', '處室', '職稱', '權限', '負責模組']
    : ['姓名', '帳號', '處室', '職稱', '權限'];

  const sampleModules = hasModules
    ? appConfig.modules.slice(0, 2).map((m) => m.label).join('、')
    : '';

  const rows: string[][] = [
    headers,
    hasModules
      ? ['王小明', 'wang.xm', '總務處', '出納組長', nonAdminRole?.label || '', sampleModules]
      : ['王小明', 'wang.xm', '教務處', '教學組長', nonAdminRole?.label || ''],
    hasModules
      ? ['陳小華', 'chen.xh', '教務處', '教務主任', adminRole?.label || '', '']
      : ['陳小華', 'chen.xh', '教務處', '教務主任', adminRole?.label || ''],
  ];

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = hasModules
    ? [{ wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 30 }]
    : [{ wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, sheet, '帳號匯入範本');

  const roleLabels = appConfig.roles.map((r) => `「${r.label}」`).join('、');
  const notes: string[][] = [
    ['欄位', '說明'],
    ['系統', `${appConfig.name}（${appConfig.id}）`],
    ['姓名', '必填。'],
    ['帳號', `必填。只輸入 @ 之前的部分會自動補上「${DEFAULT_EMAIL_DOMAIN}」；若為其他網域請輸入完整 Email。若此 Email 已在全校帳號名單中，會直接為其開通本系統權限。`],
    ['處室', `必填，請填入以下其中一項：${VALID_DEPTS.join('、')}。`],
    ['職稱', '選填（例如：教務主任、教學組長）。'],
    ['權限', `必填，請填入：${roleLabels}。`],
  ];
  if (hasModules) {
    notes.push(['負責模組', '僅非管理者角色需要填寫；管理者可存取全部模組，留空即可。多個模組請用頓號（、）或逗號分隔。']);
    notes.push(['可填入的模組名稱', appConfig.modules.map((m) => m.label).join('、')]);
  }
  const notesSheet = XLSX.utils.aoa_to_sheet(notes);
  notesSheet['!cols'] = [{ wch: 18 }, { wch: 76 }];
  XLSX.utils.book_append_sheet(wb, notesSheet, '填寫說明');

  return wb;
}

export function parseAccountImportWorkbook(
  workbook: { SheetNames?: string[]; Sheets?: Record<string, unknown> } | null | undefined,
  XLSX: XlsxLike,
): { rows: ImportRowInput[]; error: string | null } {
  const sheetName = workbook?.SheetNames?.[0];
  const sheet = sheetName && workbook?.Sheets?.[sheetName];
  if (!sheet) return { rows: [], error: '找不到工作表內容，請確認檔案格式正確。' };

  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (aoa.length === 0) return { rows: [], error: '檔案是空的，請至少填寫一筆帳號資料。' };

  const headerRow = aoa[0].map((cell) => cellText(cell));
  const fieldByColumn = headerRow.map((header) => HEADER_TO_FIELD[header] || null);
  if (!fieldByColumn.includes('name') || !fieldByColumn.includes('account')) {
    return {
      rows: [],
      error: '找不到「姓名」或「帳號」欄位標題，請使用「下載範例檔」提供的範本格式。',
    };
  }

  const rows: ImportRowInput[] = aoa
    .slice(1)
    .map((line) => {
      const row: ImportRowInput = {
        name: '',
        account: '',
        dept: '',
        jobTitle: '',
        role: '',
        modules: '',
      };
      fieldByColumn.forEach((field, idx) => {
        if (field) row[field] = cellText(line[idx]);
      });
      return row;
    })
    .filter((row) => row.name || row.account);

  if (rows.length === 0) {
    return { rows: [], error: '找不到任何帳號資料列，請確認範本中至少有一筆資料。' };
  }

  return { rows, error: null };
}
