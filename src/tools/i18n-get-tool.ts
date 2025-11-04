import { I18nReader } from '../core/i18n-reader.js';
import type { GetToolArgs, I18nMCPTool } from '../types/i18n-types';
import { normalizeLocales } from '../utils/locale-normalizer.js';

export const i18nGetTool: I18nMCPTool<GetToolArgs> = {
  name: 'i18n-get',
  description:
    'Read translation content from i18n files using dot-notation paths. Returns the value directly for single locale, or {success, results: {locale: value}} for multiple locales.',
  inputSchema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The dot-notation path to the translation key (e.g., "HOME.NAV.LIST.0.TITLE")',
      },
      locale: {
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        description:
          'The locale(s) to read from. Can be a single locale (e.g., "zh-tw") or array of locales (e.g., ["zh-tw", "en"])',
      },
    },
    required: ['path', 'locale'],
  },
  handler: async (args, manager) => {
    try {
      const { path, locale: rawLocale } = args;
      const locale = normalizeLocales(rawLocale);

      // 驗證參數
      if (!path || path.trim() === '') {
        return {
          isError: true,
          content: 'path is required and cannot be empty',
        };
      }

      if (!locale) {
        return {
          isError: true,
          content: 'locale is required',
        };
      }

      const reader = new I18nReader(manager);

      // 檢測 locale 是否為陣列（多語系）
      if (Array.isArray(locale)) {
        if (locale.length === 0) {
          return {
            isError: true,
            content: 'locale array cannot be empty',
          };
        }

        const result = await reader.getMultiLocale(path, locale);
        return {
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      // 單語系讀取
      if (typeof locale !== 'string' || locale.trim() === '') {
        return {
          isError: true,
          content: 'locale must be a non-empty string or array of strings',
        };
      }

      const result = await reader.get(path, locale);

      // 精簡格式：成功只回傳資料值，失敗回傳錯誤
      if (result.success && result.data !== undefined) {
        return {
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify(result.data, null, 2),
            },
          ],
        };
      } else {
        return {
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: result.error || 'Unknown error' }, null, 2),
            },
          ],
        };
      }
    } catch (error) {
      return {
        isError: true,
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  },
};
