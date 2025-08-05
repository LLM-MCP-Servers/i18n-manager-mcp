/**
 * i18n Manager MCP
 *
 * 主要匯出點，可作為程式庫使用
 */

// 核心服務
export { I18nManager } from './services/i18n-manager.js';

// 核心業務邏輯
export { I18nReader } from './core/i18n-reader.js';
export { I18nWriter } from './core/i18n-writer.js';
export { I18nDeleter } from './core/i18n-deleter.js';
export { I18nPathLister } from './core/i18n-path-lister.js';

// 工具函數
export * from './services/path-utils.js';
export * from './services/file-handler.js';

// 類型定義
export * from './types/i18n-types.js';

// MCP 工具（可選匯出）
export * from './tools/index.js';
