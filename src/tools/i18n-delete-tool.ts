import { I18nDeleter } from '../core/i18n-deleter.js';
import type { DeleteToolArgs, I18nMCPTool } from '../types/i18n-types';
import { normalizeLocales } from '../utils/locale-normalizer.js';

export const i18nDeleteTool: I18nMCPTool<DeleteToolArgs> = {
  name: 'i18n-delete',
  description:
    'Delete translation content from i18n files using dot-notation paths. Returns true on success for single locale, or {success, results: {locale: true}} for multiple locales.',
  inputSchema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description:
          'The dot-notation path to the translation key to delete (e.g., "HOME.NAV.LIST.0.TITLE")',
      },
      locale: {
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        description:
          'The locale(s) to delete from. Can be a single locale (e.g., "zh-tw") or array of locales (e.g., ["zh-tw", "en"])',
      },
    },
    required: ['path', 'locale'],
  },
  handler: async (args, manager) => {
    try {
      const { path, locale: rawLocale } = args as DeleteToolArgs;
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

      const deleter = new I18nDeleter(manager);

      // 檢測 locale 是否為陣列（多語系）
      if (Array.isArray(locale)) {
        if (locale.length === 0) {
          return {
            isError: true,
            content: 'locale array cannot be empty',
          };
        }

        const result = await deleter.deleteMultiLocale(path, locale);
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

      // 單語系刪除
      if (typeof locale !== 'string' || locale.trim() === '') {
        return {
          isError: true,
          content: 'locale must be a non-empty string or array of strings',
        };
      }

      const result = await deleter.delete(path, locale);

      // 精簡格式：成功回傳 true，失敗回傳錯誤
      if (result.success) {
        return {
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify(true, null, 2),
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
