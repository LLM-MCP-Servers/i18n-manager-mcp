import { I18nWriter } from '../core/i18n-writer.js';
import type { SetToolArgs, I18nMCPTool } from '../types/i18n-types';
import { normalizeLocales } from '../utils/locale-normalizer.js';

export const i18nSetTool: I18nMCPTool<SetToolArgs> = {
  name: 'i18n-set',
  description:
    'Set translation content in i18n files using dot-notation paths. Returns the set value for single locale, or {success, results: {locale: value}} for multiple locales.',
  inputSchema: {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'The dot-notation path to the translation key (e.g., "HOME.NAV.LIST.0.TITLE")',
      },
      value: {
        description: 'The value to set (can be string, number, boolean, object, or array)',
      },
      locale: {
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        description:
          'The locale(s) to write to. Can be a single locale (e.g., "zh-tw") or array of locales (e.g., ["zh-tw", "en"])',
      },
    },
    required: ['path', 'value', 'locale'],
  },
  handler: async (args, manager) => {
    try {
      const { path, value, locale: rawLocale } = args;
      const locale = normalizeLocales(rawLocale);

      // 驗證參數
      if (!path || path.trim() === '') {
        return {
          isError: true,
          content: 'path is required and cannot be empty',
        };
      }

      if (value === undefined || value === null) {
        return {
          isError: true,
          content: 'value is required and cannot be null or undefined',
        };
      }

      if (!locale) {
        return {
          isError: true,
          content: 'locale is required',
        };
      }

      // 嘗試解析 JSON 字串（針對 Claude Code 的序列化問題）
      let processedValue = value;
      if (typeof value === 'string') {
        try {
          // 檢查是否為 JSON 字串
          const parsed = JSON.parse(value);
          // 只有當解析結果是物件或陣列時才使用解析後的值
          if (typeof parsed === 'object' && parsed !== null) {
            processedValue = parsed;
          }
        } catch {
          // 如果解析失敗，保持原始字串值
        }
      }

      const writer = new I18nWriter(manager);

      // 檢測 locale 是否為陣列（多語系）
      if (Array.isArray(locale)) {
        if (locale.length === 0) {
          return {
            isError: true,
            content: 'locale array cannot be empty',
          };
        }

        const result = await writer.setMultiLocale(path, processedValue, locale);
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

      // 單語系設定
      if (typeof locale !== 'string' || locale.trim() === '') {
        return {
          isError: true,
          content: 'locale must be a non-empty string or array of strings',
        };
      }

      const result = await writer.set(path, processedValue, locale);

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
