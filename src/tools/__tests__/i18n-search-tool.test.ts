import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { i18nSearchTool } from '../i18n-search-tool';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment } from '../../__tests__/helpers/test-environment';
import type { I18nObject } from '../../types/i18n-types';

const searchTestData: I18nObject = {
  HOME: {
    TITLE: '首頁標題',
    SUBTITLE: '首頁副標題',
    NAV: {
      TITLE: '導航選單',
      ITEMS: [
        { LABEL: '首頁連結', URL: '/home' },
        { LABEL: '關於我們', URL: '/about' },
      ],
    },
  },
  ABOUT: {
    TITLE: '關於頁面',
    CONTENT: '關於我們的詳細內容',
  },
};

describe('i18nSearchTool', () => {
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupLocales([{ locale: 'zh-tw', data: searchTestData }]);
    manager = new I18nManager(testDir);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('基本搜尋功能', () => {
    test('應該正確搜尋單一查詢字串', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁標題',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        expect(result.content[0].type).toBe('text');
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        expect(data.results.length).toBeGreaterThan(0);
        expect(data.results[0].path).toBe('HOME.TITLE');
        expect(data.results[0].value).toBe('首頁標題');
      }
    });

    test('應該正確搜尋多個查詢字串', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: ['首頁標題', '關於頁面'],
          locale: 'zh-tw',
          options: { threshold: 0 }, // 使用完全匹配確保只有 2 個結果
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        expect(data.results.length).toBe(2);
        const paths = data.results.map((r: any) => r.path);
        expect(paths).toContain('HOME.TITLE');
        expect(paths).toContain('ABOUT.TITLE');
      }
    });

    test('應該支援模糊搜尋', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
          options: { threshold: 0.3 },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        expect(data.results.length).toBeGreaterThan(0);
      }
    });
  });

  describe('選項處理', () => {
    test('應該支援完全匹配模式', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁標題',
          locale: 'zh-tw',
          options: { threshold: 0 },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        expect(data.results.length).toBe(1);
        expect(data.results[0].value).toBe('首頁標題');
      }
    });

    test('應該支援結果限制', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
          options: { threshold: 0.5, limit: 2 },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        expect(data.results.length).toBeLessThanOrEqual(2);
      }
    });

    test('應該支援 includeScore 選項', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
          options: { threshold: 0.3, includeScore: true },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        if (data.results.length > 0) {
          expect(data.results[0].score).toBeDefined();
        }
      }
    });

    test('應該支援 includeMatches 選項', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
          options: { threshold: 0.3, includeMatches: true },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBe(true);
        if (data.results.length > 0) {
          expect(data.results[0].matches).toBeDefined();
        }
      }
    });
  });

  describe('錯誤處理', () => {
    test('應該處理空查詢字串', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(true);
      expect(result.content).toContain('query');
    });

    test('應該處理空陣列查詢', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: [],
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(true);
      expect(result.content).toContain('query');
    });

    test('應該處理不存在的語系', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: 'test',
          locale: 'fr',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        // 精簡格式：失敗回傳 { error: string }
        expect(data).toHaveProperty('error');
        expect(data.error).toContain('not found');
      }
    });

    test('應該處理無效的 threshold', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: 'test',
          locale: 'zh-tw',
          options: { threshold: 2.0 },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        // 精簡格式：失敗回傳 { error: string }
        expect(data).toHaveProperty('error');
        expect(data.error).toContain('Threshold');
      }
    });

    test('應該處理無效的 limit', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: 'test',
          locale: 'zh-tw',
          options: { limit: -5 },
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        // 精簡格式：失敗回傳 { error: string }
        expect(data).toHaveProperty('error');
        expect(data.error).toContain('Limit');
      }
    });
  });

  describe('回應格式', () => {
    test('應該包含 success 欄位', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.success).toBeDefined();
        expect(typeof data.success).toBe('boolean');
      }
    });

    test('應該包含 results 陣列', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.results).toBeDefined();
        expect(Array.isArray(data.results)).toBe(true);
      }
    });

    test('應該包含 total 欄位', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        expect(data.total).toBeDefined();
        expect(typeof data.total).toBe('number');
      }
    });

    test('不應該包含 locale 欄位（精簡格式）', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        // 精簡格式：移除 locale 欄位（LLM 已知）
        expect(data.locale).toBeUndefined();
      }
    });

    test('不應該包含 query 欄位（精簡格式）', async () => {
      const result = await i18nSearchTool.handler(
        {
          query: '首頁標題',
          locale: 'zh-tw',
        },
        manager,
      );

      expect(result.isError).toBe(false);
      if (!result.isError) {
        const data = JSON.parse(result.content[0].text);
        // 精簡格式：移除 query 欄位（LLM 已知）
        expect(data.query).toBeUndefined();
      }
    });
  });

  describe('工具定義', () => {
    test('應該有正確的名稱', () => {
      expect(i18nSearchTool.name).toBe('i18n-search');
    });

    test('應該有描述', () => {
      expect(i18nSearchTool.description).toBeDefined();
      expect(typeof i18nSearchTool.description).toBe('string');
      expect(i18nSearchTool.description.length).toBeGreaterThan(0);
    });

    test('應該有正確的 inputSchema', () => {
      expect(i18nSearchTool.inputSchema).toBeDefined();
      expect(i18nSearchTool.inputSchema.type).toBe('object');
      expect(i18nSearchTool.inputSchema.properties).toBeDefined();
      expect(i18nSearchTool.inputSchema.required).toContain('query');
      expect(i18nSearchTool.inputSchema.required).toContain('locale');
    });
  });
});
