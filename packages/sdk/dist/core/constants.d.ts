import type { AppDefinition } from './types';
export declare const HUB_PROJECT_ID = "ltps-account-hub";
export declare const ACCOUNTS_DATABASE_ID = "(default)";
export declare const DEFAULT_HUB_URL = "https://ltps-account-hub.mihsia.workers.dev";
export declare const DEFAULT_EMAIL_DOMAIN = "@tmail.ilc.edu.tw";
export declare const EMAIL_DOMAIN_OPTIONS: readonly ["tmail.ilc.edu.tw", "gmail.com"];
/**
 * 僅允許安全的外部連結協定（https:// 或本機開發用 http://localhost），
 * 阻擋 javascript:、data: 等潛在 XSS 危險協定。
 */
export declare function sanitizeExternalUrl(raw?: string | null): string | null;
export declare const VALID_DEPTS: readonly ["校長室", "教務處", "學務處", "總務處", "人事室", "會計室", "輔導室", "幼兒園", "其他"];
export declare const DEFAULT_APPS: Record<string, AppDefinition>;
