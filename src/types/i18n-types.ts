// 基本類型定義
export type I18nValue = string | number | boolean | I18nObject | I18nArray;
export type I18nObject = { [key: string]: I18nValue };
export type I18nArray = I18nValue[];

// 路徑相關類型
export type I18nPath = string;
export type Locale = string;
export type LocaleInput = Locale | Locale[]; // 支援單語系或多語系輸入

// 操作結果類型
export interface I18nOperationResult<T = I18nValue> {
  success: boolean;
  data?: T;
  error?: string;
  path?: I18nPath;
  locale?: Locale;
}

// 多語系操作結果（精簡格式：成功只回傳 {locale: value}，失敗包含錯誤）
export interface MultiLocaleOperationResult<T = I18nValue> {
  success: boolean;
  results: Record<Locale, T | { error: string }>;
  error?: string;
}

// 路徑列表結果
export interface PathListResult {
  success: boolean;
  paths: I18nPath[];
  error?: string;
}

// 批量操作相關類型
export interface BatchOperation {
  type: 'get' | 'set' | 'delete';
  path: I18nPath;
  value?: I18nValue; // 只有 set 操作需要
  locale?: LocaleInput; // 可選的語系，優先於全域語系
}

// 批量操作的精簡結果項目：成功回傳資料，失敗回傳錯誤物件
export type BatchOperationItem = I18nValue | { error: string };

export interface BatchOperationResult {
  success: boolean;
  results: BatchOperationItem[];
  error?: string;
}

// 檔案處理相關類型
export interface I18nFileInfo {
  locale: Locale;
  filePath: string;
  exists: boolean;
  lastModified?: Date;
}

// MCP 工具參數類型
export interface GetToolArgs {
  path: I18nPath;
  locale: LocaleInput;
}

export interface SetToolArgs {
  path: I18nPath;
  value: I18nValue;
  locale: LocaleInput;
}

export interface DeleteToolArgs {
  path: I18nPath;
  locale: LocaleInput;
}

export interface ListPathsToolArgs {
  basePath: I18nPath;
  locale: Locale; // list-paths 只支援單語系
}

export interface BatchToolArgs {
  operations: BatchOperation[];
  locale?: LocaleInput; // 可選的全域語系設定
}

// 搜尋相關類型
export interface SearchOptions {
  threshold?: number; // 0-1，0 = 完全符合，1 = 任意匹配，預設 0.3
  limit?: number; // 結果數量限制，預設 10
  includeScore?: boolean; // 包含匹配分數，預設 true
  includeMatches?: boolean; // 包含匹配細節，預設 false
  minMatchCharLength?: number; // 最小匹配字元長度
  distance?: number; // 搜尋距離
  ignoreLocation?: boolean; // 是否忽略位置
  findAllMatches?: boolean; // 是否找出所有匹配
  [key: string]: any; // 允許其他 fuse.js 選項
}

export interface SearchResultItem {
  path: I18nPath;
  value: I18nValue;
  score?: number; // 匹配分數（0-1，越小越好）
  matches?: any[]; // 匹配細節
}

// 精簡格式：移除 locale 和 query（LLM 已知）
export interface SearchResponse {
  success: boolean;
  results: SearchResultItem[];
  total: number; // 總匹配數
  error?: string;
}

export interface SearchToolArgs {
  query: string | string[]; // 單個或多個查詢字串
  locale: Locale; // 目標語系
  options?: SearchOptions;
}

// 配置相關類型
export interface I18nManagerConfig {
  localesPath: string;
  supportedLocales?: Locale[];
  defaultLocale?: Locale;
}

// MCP 工具相關類型
export interface I18nToolResponse {
  isError: boolean;
  content: any;
}

export interface I18nToolHandler<Args = unknown> {
  (
    args: Args,
    manager: import('../services/i18n-manager.js').I18nManager,
  ): Promise<I18nToolResponse>;
}

export interface I18nMCPTool<HandlerArgs = unknown> {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, any>;
    required: string[];
  };
  handler: I18nToolHandler<HandlerArgs>;
}

// 錯誤類型
export class I18nError extends Error {
  constructor(
    message: string,
    public code: string,
    public path?: I18nPath,
    public locale?: Locale,
  ) {
    super(message);
    this.name = 'I18nError';
  }
}

// 錯誤代碼常數
export const I18N_ERROR_CODES = {
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  PATH_NOT_FOUND: 'PATH_NOT_FOUND',
  INVALID_PATH: 'INVALID_PATH',
  INVALID_VALUE: 'INVALID_VALUE',
  PARSE_ERROR: 'PARSE_ERROR',
  WRITE_ERROR: 'WRITE_ERROR',
  LOCALE_NOT_SUPPORTED: 'LOCALE_NOT_SUPPORTED',
} as const;
