import { I18nPathLister } from '../core/i18n-path-lister.js';
import type { ListPathsToolArgs, I18nMCPTool } from '../types/i18n-types';

export const i18nListPathsTool: I18nMCPTool<ListPathsToolArgs> = {
  name: 'i18n-list-paths',
  description:
    'List all available translation paths under a base path in i18n files. Returns {success, paths: [path1, path2, ...]}.',
  inputSchema: {
    type: 'object',
    properties: {
      basePath: {
        type: 'string',
        description:
          'The base path to list paths under (e.g., "HOME", "HOME.NAV", empty string for root)',
      },
      locale: {
        type: 'string',
        description: 'The locale to list paths from (e.g., "zh-tw", "en")',
      },
    },
    required: ['basePath', 'locale'],
  },
  handler: async (args, manager) => {
    try {
      const { basePath, locale } = args;

      // 驗證參數
      if (basePath === undefined || basePath === null) {
        return {
          isError: true,
          content: 'basePath is required (use empty string for root paths)',
        };
      }

      if (!locale || locale.trim() === '') {
        return {
          isError: true,
          content: 'locale is required and cannot be empty',
        };
      }

      const pathLister = new I18nPathLister(manager);
      const result = await pathLister.listPaths(basePath, locale);

      return {
        isError: false,
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  },
};
