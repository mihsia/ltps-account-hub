import { CURRENT_APP_DATE, CURRENT_APP_VERSION } from './changelog';

export interface ManualSection {
  id: string;
  title: string;
  adminOnly?: boolean;
  paragraphs: string[];
  steps?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  tips?: string[];
}

export const MANUAL_VERIFIED_VERSION = CURRENT_APP_VERSION;
export const MANUAL_UPDATED_DATE = CURRENT_APP_DATE;

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'overview',
    title: '一、系統簡介與校級單一登入（SSO）',
    paragraphs: [
      '「利澤國小校級統一帳號管理中心」是全校各校務系統共用的身分與權限中樞。教職員只需使用同一組學校或個人 Google 帳號，即可依授權免重複建帳登入各個校務系統（例如基金預算管理系統、校長儀表板、校園巡堂系統及未來新開發之系統）。',
      '本中心採用獨立 Firebase 專案與跨專案 Custom Token 換證機制，各業務系統可透過 @ltps/account-sdk 直接嵌入一致的帳號管理介面，同時確保各系統資料庫彼此隔離、互不干擾。',
    ],
  },
  {
    id: 'login',
    title: '二、Google 登入與帳號啟用',
    paragraphs: [
      '所有教職員帳號均由系統管理員預先建立於校級白名單中，不開放陌生帳號自行註冊。',
    ],
    steps: [
      '開啟校級帳號管理中心或任一已整合之校務系統登入頁。',
      '點選「使用 Google 帳號登入」，並選擇管理員為您建立的 Email（預設為 @tmail.ilc.edu.tw 或指定 Gmail）。',
      '登入成功後，系統將自動核對您的校級狀態與該系統之角色／模組權限並立即生效。',
    ],
    tips: [
      '若出現「此帳號尚未建立」或「尚未開通本系統權限」，請聯絡該業務系統管理者或校級超級管理員協助開通。',
      '若瀏覽器封鎖了 Google 登入彈出視窗，請在網址列右側允許彈出式視窗後再重試。',
    ],
  },
  {
    id: 'roles',
    title: '三、雙層管理員分權與權限對照',
    paragraphs: [
      '為兼顧各處室自主管理彈性與全校資安控管，系統嚴格區分「校級超級管理員」與「單一系統管理員」兩層管理權限：',
    ],
    table: {
      headers: ['身分層級', '適用對象', '可操作範圍'],
      rows: [
        ['校級超級管理員', '校長／資訊組長／總管理員', '管理全校教職員主檔、跨系統指派權限、全校停用（離職／調校）、維護系統註冊表與檢視全校稽核紀錄。'],
        ['單一系統管理員', '各業務系統負責人（如會計、教務）', '於所負責系統內新增人員（已存在全校者自動開通）、調整本系統角色／模組、執行單系統停權；不可動其他系統或全校停用。'],
        ['唯讀檢視人員', '具備檢視權之填報人員', '可查閱該系統帳號名單與權限配置，無法執行新增、編輯或停用異動。'],
        ['一般教職員', '各處室填報與使用人員', '登入後僅顯示個人已開通之校務系統清單與快捷入口。'],
      ],
    },
    tips: [
      '系統啟動超級管理員（Bootstrap Admin）與管理者自身均受保護，無法誤按自我降權或自我停用。',
    ],
  },
  {
    id: 'manage-accounts',
    title: '四、新增、編輯與 Excel 批次匯入帳號',
    paragraphs: [
      '在「全校教職員與權限」頁面中，可透過頂部統計卡片快速切換篩選（全部／啟用中／校級超管／已停用），並搭配處室膠囊與關鍵字即時搜尋。',
    ],
    steps: [
      '單筆新增：點選「＋ 新增帳號」，填寫姓名、帳號名稱（可快速選取 @tmail.ilc.edu.tw 或 @gmail.com）、處室、職稱與目標系統角色／模組。若該 Email 已存在全校名單，系統會自動為其開通新系統權限，無須重複建帳。',
      '批次匯入：先點選「下載範例檔」取得對應系統之 .xlsx 範本（內含「填寫說明」工作表），依格式填入名單後點選「匯入 Excel」即可批次建立並查看逐列成功／失敗摘要。',
      '編輯與跨系統指派：點擊人員列右側「編輯」可修改基本資料；校級超管點選「指派系統」即可在同一視窗切換不同系統並調整其角色與負責模組。',
    ],
  },
  {
    id: 'revocation',
    title: '五、單系統停權 vs. 全校停用（離職／調校）',
    paragraphs: [
      '為避免業務交接誤影響其他校務系統，停權操作刻意分為兩個層級：',
    ],
    table: {
      headers: ['操作項目', '適用情境', '實際影響'],
      rows: [
        ['單系統停權', '業務輪調（例如不再兼任預算填報，但仍需使用巡堂系統）', '僅關閉該人員於指定系統的存取權限，不影響其 Google 登入與其他系統使用。'],
        ['全校停用', '教職員離職、退休或調校', '立即撤銷 Firebase Auth 登入工作階段（Refresh Token）並封鎖所有校務系統登入；操作前需經二次確認彈窗。'],
      ],
    },
    tips: [
      '所有停用皆採「軟停用」保留紀錄，歷史填報與稽核軌跡永遠保持可追溯性，日後亦可隨時「恢復啟用」。',
    ],
  },
  {
    id: 'app-registry',
    title: '六、系統註冊表管理與新系統串接',
    adminOnly: true,
    paragraphs: [
      '未來學校開發新的 Web 系統時，校級超級管理員不需修改帳號中心程式碼，即可於「系統註冊表管理」完成登記並開始授權。',
    ],
    steps: [
      '切換至左側「系統註冊表管理」，點選「＋ 註冊新校務系統」。',
      '填入唯一的系統代碼（appId，如 music）、系統名稱、目標 Firebase 專案 ID（targetProjectId）與系統網址。',
      '若新系統屬於獨立 Firebase 專案，將該專案服務帳戶加入帳號中心 Secret（APP_SERVICE_ACCOUNTS），並於前端引入 @ltps/account-sdk 即可完成跨專案 SSO。',
    ],
  },
  {
    id: 'changelog',
    title: '七、稽核紀錄、PWA 安裝與系統日誌',
    paragraphs: [
      '每一次建帳、權限調整、停權與系統註冊皆會自動寫入「跨系統稽核紀錄」，方便管理員依關鍵字或全校／單系統範圍追蹤。',
      '本系統完整支援 PWA（Progressive Web App），在電腦 Chrome／Edge 可點擊側邊欄「安裝成桌面 App」，在 iPhone／iPad Safari 可透過「分享 → 加入主畫面」以全螢幕 App 模式開啟使用。',
    ],
  },
];
