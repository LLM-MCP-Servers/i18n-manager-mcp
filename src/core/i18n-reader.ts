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

export class I18nReader {
  constructor(private manager: I18nManager) {}

  async get(path: I18nPath, locale: Locale): Promise<I18nOperationResult> {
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
      const value = _.get(data, pathSegments) as I18nValue;

      if (value === undefined) {
        return {
          success: false,
          error: `Path not found: ${path}`,
          path,
          locale,
        };
      }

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

  async getMultiLocale(path: I18nPath, locales: Locale[]): Promise<MultiLocaleOperationResult> {
    const results: Record<Locale, I18nValue | { error: string }> = {};
    let hasError = false;

    for (const locale of locales) {
      const result = await this.get(path, locale);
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
