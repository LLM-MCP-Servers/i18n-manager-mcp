import _ from 'lodash';
import { I18nManager } from '../services/i18n-manager.js';
import { parsePath, validatePath } from '../services/path-utils.js';
import type {
  I18nOperationResult,
  MultiLocaleOperationResult,
  I18nPath,
  Locale,
  I18nValue,
} from '../types/i18n-types';

export class I18nDeleter {
  constructor(private manager: I18nManager) {}

  async delete(path: I18nPath, locale: Locale): Promise<I18nOperationResult> {
    try {
      if (!validatePath(path)) {
        return {
          success: false,
          error: `Invalid path: ${path}`,
          path,
          locale,
        };
      }

      const exists = await this.manager.localeFileExists(locale);
      if (!exists) {
        return {
          success: false,
          error: `Locale file not found: ${locale}`,
          path,
          locale,
        };
      }

      const data = await this.manager.readLocaleFile(locale);
      const pathSegments = parsePath(path);

      // 檢查路徑是否存在
      const value = _.get(data, pathSegments);
      if (value === undefined) {
        return {
          success: false,
          error: `Path not found: ${path}`,
          path,
          locale,
        };
      }

      // 複製資料以避免直接修改
      const newData = _.clone(data);

      // 使用 lodash unset 來刪除深層路徑
      _.unset(newData, pathSegments);

      // 寫入檔案
      await this.manager.writeLocaleFile(locale, newData);

      return {
        success: true,
        path,
        locale,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        path,
        locale,
      };
    }
  }

  async deleteMultiLocale(path: I18nPath, locales: Locale[]): Promise<MultiLocaleOperationResult> {
    const results: Record<Locale, I18nValue | { error: string }> = {};
    let hasError = false;

    for (const locale of locales) {
      const result = await this.delete(path, locale);
      if (result.success) {
        // 成功：回傳 true 表示已刪除
        results[locale] = true;
      } else {
        // 失敗：回傳錯誤物件
        results[locale] = { error: result.error || 'Unknown error' };
        hasError = true;
      }
    }

    return {
      success: !hasError,
      results,
      error: hasError ? 'Some locales failed' : undefined,
    };
  }
}
