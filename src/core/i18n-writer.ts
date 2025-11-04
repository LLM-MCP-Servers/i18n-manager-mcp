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

export class I18nWriter {
  constructor(private manager: I18nManager) {}

  async set(path: I18nPath, value: I18nValue, locale: Locale): Promise<I18nOperationResult> {
    try {
      if (!validatePath(path)) {
        return {
          success: false,
          error: `Invalid path: ${path}`,
          path,
          locale,
        };
      }

      let data = {};

      // 如果檔案存在，讀取現有資料
      const exists = await this.manager.localeFileExists(locale);
      if (exists) {
        data = await this.manager.readLocaleFile(locale);
      }

      // 複製資料以避免直接修改
      const newData = _.clone(data);
      const pathSegments = parsePath(path);

      // 使用 lodash set 來設定深層路徑
      _.set(newData, pathSegments, value);

      // 寫入檔案
      await this.manager.writeLocaleFile(locale, newData);

      return {
        success: true,
        data: value,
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

  async setMultiLocale(
    path: I18nPath,
    value: I18nValue,
    locales: Locale[],
  ): Promise<MultiLocaleOperationResult> {
    const results: Record<Locale, I18nValue | { error: string }> = {};
    let hasError = false;

    for (const locale of locales) {
      const result = await this.set(path, value, locale);
      if (result.success && result.data !== undefined) {
        // 成功：只回傳資料值
        results[locale] = result.data;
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
