export type ChangelogCategory = 'feature' | 'fix' | 'perf' | 'infra';

export interface ChangelogEntry {
  version: string;
  date: string;
  category: ChangelogCategory;
  title: string;
  summary: string;
  highlights: string[];
}

export const CURRENT_APP_VERSION = 'v1.2.0';
export const CURRENT_APP_DATE = '2026-11-28';

export const CHANGELOG_CATEGORY_LABELS: Record<ChangelogCategory, string> = {
  feature: '新增功能',
  fix: '問題修正',
  perf: '效能優化',
  infra: '架構與部署',
};

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: 'v1.2.0',
    date: '2026-11-28',
    category: 'feature',
    title: '統一利澤校務側邊選單風格、新增操作手冊與系統日誌，並修正 PWA 視窗右側溢位',
    summary:
      '全面對齊利澤國小校務系統一致的多彩圖示側邊選單設計，補齊內建操作手冊（支援列印／下載 PDF）與系統版本演進日誌，同時修正桌面版 PWA 視窗寬度下的水平溢位問題。',
    highlights: [
      '左側選單改版：採用分組式多彩圓角圖示設計（帳號管理／系統與安全／說明與紀錄），底部固定顯示系統版本與更新日期，個人資訊移至頂部列。',
      '新增「操作手冊」：內建完整目錄導覽、雙層管理員權限對照表、單系統與全校停權差異說明，並支援一鍵列印／另存 PDF 手冊。',
      '新增「系統日誌」：支援依類別（新增功能／問題修正／效能優化／架構與部署）篩選與關鍵字搜尋，完整呈現由新到舊版本演進紀錄。',
      '版面溢位修正：補齊全域 border-box 盒模型與彈性容器防溢位設定，解決桌面 PWA 視窗右側按鈕與文字遭裁切問題。',
    ],
  },
  {
    version: 'v1.1.1',
    date: '2026-11-28',
    category: 'infra',
    title: '接入 Cloudflare Workers 靜態託管、完整 PWA 安裝與 RWD 行動版體驗升級',
    summary:
      '將獨立帳號管理後台部署至 Cloudflare Workers 邊緣節點，導入完整 PWA 離線快取與可安裝 Manifest，並針對手機與平板大幅優化觸控操作體驗。',
    highlights: [
      'Cloudflare 接入：新增 wrangler.jsonc 與安全標頭（含 Cross-Origin-Opener-Policy 確保 Google 彈窗登入順暢），推送 main 即自動建置上線。',
      'PWA 完整支援：自動產生 192/512/Maskable/Apple Touch 品牌圖示、新版本更新提示條、離線狀態橫幅，以及桌面與 iOS 主畫面安裝引導。',
      '互動細節升級：加入處室色系頭像圓標、可點擊統計快篩卡片、一鍵複製 Email、骨架屏載入、手機端 Bottom Sheet 彈窗與全校停用二次確認防護。',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-11-28',
    category: 'infra',
    title: '切換至方案 B 獨立 Firebase 專案與跨專案 Custom Token Broker',
    summary:
      '將校級帳號中心完全獨立為專屬 Firebase 專案（ltps-account-hub），透過 Custom Token Broker 讓不同 Firebase 專案的校務系統皆可共用同一套 Google 登入與雙層權限。',
    highlights: [
      '跨專案換證 API（accounts_issueAppToken）：驗證校級帳號後自動簽發目標專案 Custom Token，並保留原有 UID 與專案隔離之精簡 Custom Claims。',
      'Secret Manager 金鑰管理：各業務專案服務帳戶安全存放於 GCP Secret Manager（APP_SERVICE_ACCOUNTS），不進入程式碼儲存庫。',
      '跨專案遷移工具：提供 migrate-from-finance 腳本，完整遷移既有財務預算系統帳號並同步寫入 Custom Claims。',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026-11-28',
    category: 'feature',
    title: '建立利澤國小校級統一帳號管理中心與共用前端 SDK（@ltps/account-sdk）',
    summary:
      '將帳號管理機制從單一業務系統抽離，建立獨立資料庫、雙層管理員分權後端模組與跨系統共用嵌入式管理元件。',
    highlights: [
      '雙層管理員分權：嚴格區分「校級超級管理員」與「單一系統管理員」，保護系統啟動超管不可被降權或停用。',
      '共用嵌入式元件（@ltps/account-sdk/react）：相容 React 18 與 19、無外部 CSS 框架依賴，支援單系統 app 模式與全校 hub 模式。',
      '批次匯入升級：支援 .xlsx 範本動態產生與批次匯入，若 Email 已存在全校名單將自動開通本系統權限。',
    ],
  },
];
