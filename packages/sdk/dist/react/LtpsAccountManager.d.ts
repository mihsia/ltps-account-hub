import React from 'react';
import type { Functions } from 'firebase/functions';
import { type AccountHubClient, type XlsxLike } from '../core';
import './styles.css';
export interface LtpsAccountManagerProps {
    /** 'app' 為嵌入式單一系統管理模式；'hub' 為校級超級管理員全校模式 */
    mode?: 'app' | 'hub';
    /** mode='app' 時必填；mode='hub' 時可選填做預設系統篩選 */
    appId?: string;
    /** Firebase Functions 實例（或直接傳入 client 便於測試） */
    functions?: Functions | null;
    /** 可選：注入預先建立的 AccountHubClient（測試或進階用途） */
    client?: AccountHubClient | null;
    /** 目前登入者 UID（用於前端防誤按自我停用／降權，後端亦會再次驗證） */
    currentUid?: string | null;
    /** 獨立全校帳號管理後台網址（若具超管權限則顯示快捷按鈕） */
    hubUrl?: string;
    /** 可選：直接傳入 xlsx 套件（若未傳入則於點擊匯出／匯入時動態載入） */
    xlsxModule?: XlsxLike & {
        read: (data: ArrayBuffer, opts?: Record<string, unknown>) => {
            SheetNames?: string[];
            Sheets?: Record<string, unknown>;
        };
        writeFile: (wb: unknown, filename: string) => void;
    };
    /** 標題覆寫 */
    title?: string;
    /** 副標題覆寫 */
    subtitle?: string;
}
export declare function LtpsAccountManager({ mode, appId, functions, client: injectedClient, currentUid, hubUrl, xlsxModule, title, subtitle, }: LtpsAccountManagerProps): React.JSX.Element;
