import type { AppDefinition, ImportRowInput } from './types';
export declare const ACCOUNT_IMPORT_HEADERS: readonly ["姓名", "帳號", "處室", "職稱", "權限", "負責模組"];
export interface XlsxLike {
    utils: {
        book_new: () => any;
        aoa_to_sheet: (data: any[][]) => Record<string, any>;
        book_append_sheet: (wb: any, ws: any, name: string) => void;
        sheet_to_json: <T = any[]>(ws: any, opts?: Record<string, any>) => T[];
    };
}
export declare function buildAccountImportWorkbook(appConfig: AppDefinition, XLSX: XlsxLike): unknown;
export declare function parseAccountImportWorkbook(workbook: {
    SheetNames?: string[];
    Sheets?: Record<string, unknown>;
} | null | undefined, XLSX: XlsxLike): {
    rows: ImportRowInput[];
    error: string | null;
};
