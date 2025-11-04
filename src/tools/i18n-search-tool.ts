import { I18nSearcher } from '../core/i18n-searcher.js';
import type { SearchToolArgs, I18nMCPTool } from '../types/i18n-types';

export const i18nSearchTool: I18nMCPTool<SearchToolArgs> = {
  name: 'i18n-search',
  description:
    'Search translation content by text and return matching paths with fuzzy search support. Returns {success, results: [{path, value, score?}], total}.',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        description:
          'Search query (single string or array of strings for OR logic). Example: "Home" or ["Home", "About"]',
      },
      locale: {
        type: 'string',
        description: 'Target locale to search in (e.g., "zh-tw" or "en")',
      },
      options: {
        type: 'object',
        description: 'Search options for fine-tuning the search behavior',
        properties: {
          threshold: {
            type: 'number',
            minimum: 0,
            maximum: 1,
            description:
              'Fuzzy search threshold (0 = exact match, 1 = match anything). Default: 0.3',
          },
          limit: {
            type: 'number',
            minimum: 0,
            description: 'Maximum number of results to return. Default: 10',
          },
          includeScore: {
            type: 'boolean',
            description: 'Include match score in results. Default: true',
          },
          includeMatches: {
            type: 'boolean',
            description: 'Include match details in results. Default: false',
          },
          minMatchCharLength: {
            type: 'number',
            minimum: 1,
            description: 'Minimum character length for a match',
          },
          distance: {
            type: 'number',
            minimum: 0,
            description: 'Maximum distance for fuzzy matching',
          },
          ignoreLocation: {
            type: 'boolean',
            description: 'Ignore location of match in string',
          },
          findAllMatches: {
            type: 'boolean',
            description: 'Find all matches instead of stopping at first match',
          },
        },
      },
    },
    required: ['query', 'locale'],
  },
  handler: async (args, manager) => {
    try {
      const { query, locale, options } = args;

      // 驗證參數
      if (!query) {
        return {
          isError: true,
          content: 'query is required',
        };
      }

      if (Array.isArray(query) && query.length === 0) {
        return {
          isError: true,
          content: 'query array cannot be empty',
        };
      }

      if (typeof query === 'string' && query.trim() === '') {
        return {
          isError: true,
          content: 'query cannot be an empty string',
        };
      }

      if (!locale || typeof locale !== 'string' || locale.trim() === '') {
        return {
          isError: true,
          content: 'locale must be a non-empty string',
        };
      }

      const searcher = new I18nSearcher(manager);
      const result = await searcher.search(query, locale, options);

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
