import Fuse from 'fuse.js';
import type { IFuseOptions } from 'fuse.js';
import { I18nManager } from '../services/i18n-manager.js';
import type {
  SearchResponse,
  SearchOptions,
  SearchResultItem,
  Locale,
  I18nValue,
} from '../types/i18n-types';

/**
 * 可搜尋的項目
 */
interface SearchableItem {
  path: string;
  value: string; // 轉換為字串的值
  originalValue: I18nValue; // 原始值
}

/**
 * I18nSearcher - 搜尋翻譯內容
 *
 * 透過文字內容反向查詢路徑，支援模糊搜尋
 */
export class I18nSearcher {
  constructor(private manager: I18nManager) {}

  /**
   * 搜尋翻譯內容
   *
   * @param query - 查詢字串或字串陣列
   * @param locale - 目標語系
   * @param options - 搜尋選項
   * @returns 搜尋結果
   */
  async search(
    query: string | string[],
    locale: Locale,
    options?: SearchOptions,
  ): Promise<SearchResponse> {
    try {
      // 驗證輸入
      const validationError = this.validateInput(query, locale, options);
      if (validationError) {
        return {
          success: false,
          results: [],
          total: 0,
          locale,
          query,
          error: validationError,
        };
      }

      // 檢查語系檔案是否存在
      const exists = await this.manager.localeFileExists(locale);
      if (!exists) {
        return {
          success: false,
          results: [],
          total: 0,
          locale,
          query,
          error: `Locale file not found: ${locale}`,
        };
      }

      // 讀取語系檔案
      const data = await this.manager.readLocaleFile(locale);

      // 收集所有可搜尋的項目
      const searchableItems = this.collectSearchableItems(data, '');

      // 執行搜尋
      const queries = Array.isArray(query) ? query : [query];
      const mergedResults = this.searchMultipleQueries(searchableItems, queries, options);

      // 套用選項
      const includeScore = options?.includeScore !== false; // 預設為 true
      const limit = options?.limit && options.limit > 0 ? options.limit : 10;

      // 處理結果
      const results = mergedResults.slice(0, limit).map((item) => {
        const result: SearchResultItem = {
          path: item.path,
          value: item.originalValue,
        };

        if (includeScore && item.score !== undefined) {
          result.score = item.score;
        }

        if (options?.includeMatches && item.matches) {
          result.matches = item.matches;
        }

        return result;
      });

      return {
        success: true,
        results,
        total: mergedResults.length,
        locale,
        query,
      };
    } catch (error) {
      return {
        success: false,
        results: [],
        total: 0,
        locale,
        query,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * 驗證輸入參數
   */
  private validateInput(
    query: string | string[],
    locale: Locale,
    options?: SearchOptions,
  ): string | null {
    // 驗證查詢字串
    if (!query) {
      return 'Query is required';
    }

    if (Array.isArray(query)) {
      if (query.length === 0) {
        return 'Query array cannot be empty';
      }
      for (const q of query) {
        if (typeof q !== 'string' || q.trim() === '') {
          return 'All queries must be non-empty strings';
        }
      }
    } else {
      if (typeof query !== 'string' || query.trim() === '') {
        return 'Query must be a non-empty string';
      }
    }

    // 驗證語系
    if (!locale || typeof locale !== 'string' || locale.trim() === '') {
      return 'Locale must be a non-empty string';
    }

    // 驗證選項
    if (options) {
      if (options.threshold !== undefined) {
        if (
          typeof options.threshold !== 'number' ||
          options.threshold < 0 ||
          options.threshold > 1
        ) {
          return 'Threshold must be a number between 0 and 1';
        }
      }

      if (options.limit !== undefined) {
        if (typeof options.limit !== 'number' || options.limit < 0) {
          return 'Limit must be a non-negative number';
        }
      }
    }

    return null;
  }

  /**
   * 收集所有可搜尋的項目
   */
  private collectSearchableItems(value: I18nValue, currentPath: string): SearchableItem[] {
    const items: SearchableItem[] = [];

    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        // 處理陣列
        value.forEach((item, index) => {
          const newPath = currentPath ? `${currentPath}.${index}` : String(index);
          items.push(...this.collectSearchableItems(item, newPath));
        });
      } else {
        // 處理物件
        Object.keys(value).forEach((key) => {
          const newPath = currentPath ? `${currentPath}.${key}` : key;
          items.push(...this.collectSearchableItems(value[key], newPath));
        });
      }
    } else {
      // 終端值（字串、數字、布林）
      if (currentPath) {
        items.push({
          path: currentPath,
          value: String(value),
          originalValue: value,
        });
      }
    }

    return items;
  }

  /**
   * 搜尋多個查詢字串（OR 邏輯）
   */
  private searchMultipleQueries(
    items: SearchableItem[],
    queries: string[],
    options?: SearchOptions,
  ): Array<SearchableItem & { score?: number; matches?: any[] }> {
    const resultMap = new Map<string, SearchableItem & { score?: number; matches?: any[] }>();

    for (const query of queries) {
      const queryResults = this.searchSingleQuery(items, query, options);

      for (const result of queryResults) {
        const existing = resultMap.get(result.path);
        if (!existing || (result.score !== undefined && result.score < existing.score!)) {
          // 保留最佳分數
          resultMap.set(result.path, result);
        }
      }
    }

    // 轉換為陣列並排序
    const results = Array.from(resultMap.values());
    results.sort((a, b) => {
      if (a.score === undefined || b.score === undefined) return 0;
      return a.score - b.score;
    });

    return results;
  }

  /**
   * 搜尋單個查詢字串
   */
  private searchSingleQuery(
    items: SearchableItem[],
    query: string,
    options?: SearchOptions,
  ): Array<SearchableItem & { score?: number; matches?: any[] }> {
    const threshold = options?.threshold ?? 0.3;

    // 完全匹配模式
    if (threshold === 0) {
      return items
        .filter((item) => item.value === query)
        .map((item) => ({
          ...item,
          score: 0,
        }));
    }

    // 模糊搜尋模式
    const fuseOptions: IFuseOptions<SearchableItem> = {
      keys: ['value'],
      threshold,
      includeScore: true,
      includeMatches: options?.includeMatches ?? false,
      minMatchCharLength: options?.minMatchCharLength,
      distance: options?.distance,
      ignoreLocation: options?.ignoreLocation,
      findAllMatches: options?.findAllMatches,
    };

    const fuse = new Fuse(items, fuseOptions);
    const fuseResults = fuse.search(query);

    return fuseResults.map((result) => ({
      ...result.item,
      score: result.score,
      matches: result.matches ? [...result.matches] : undefined,
    }));
  }
}
