import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { I18nSearcher } from '../i18n-searcher';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment } from '../../__tests__/helpers/test-environment';
import type { I18nObject } from '../../types/i18n-types';

// 擴展測試資料，包含更多搜尋場景
const searchTestData: I18nObject = {
  HOME: {
    TITLE: '首頁標題',
    SUBTITLE: '首頁副標題',
    DESCRIPTION: '這是首頁的描述內容',
    NAV: {
      TITLE: '導航選單',
      ITEMS: [
        { LABEL: '首頁連結', URL: '/home' },
        { LABEL: '關於我們', URL: '/about' },
        { LABEL: '聯絡方式', URL: '/contact' },
      ],
    },
    SETTINGS: {
      ENABLE_FEATURE: true,
      MAX_ITEMS: 100,
      THEME: 'dark',
    },
  },
  ABOUT: {
    TITLE: '關於頁面',
    CONTENT: '關於我們的詳細內容',
    TEAM: {
      SIZE: 50,
      HIRING: true,
    },
  },
  PRODUCTS: {
    TITLE: '產品列表',
    FEATURED: {
      NAME: '精選產品',
      PRICE: 999,
      AVAILABLE: true,
    },
  },
};

const englishTestData: I18nObject = {
  HOME: {
    TITLE: 'Home Page',
    SUBTITLE: 'Welcome to our website',
    DESCRIPTION: 'This is the home page description',
    NAV: {
      TITLE: 'Navigation Menu',
      ITEMS: [
        { LABEL: 'Home Link', URL: '/home' },
        { LABEL: 'About Us', URL: '/about' },
        { LABEL: 'Contact', URL: '/contact' },
      ],
    },
  },
  ABOUT: {
    TITLE: 'About Page',
    CONTENT: 'Learn more about us',
  },
};

describe('I18nSearcher', () => {
  let searcher: I18nSearcher;
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupLocales([
      { locale: 'zh-tw', data: searchTestData },
      { locale: 'en', data: englishTestData },
    ]);
    manager = new I18nManager(testDir);
    searcher = new I18nSearcher(manager);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('完全匹配模式 (threshold: 0)', () => {
    test('應該找到完全符合的字串', async () => {
      const result = await searcher.search('首頁標題', 'zh-tw', { threshold: 0 });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      expect(result.results[0].path).toBe('HOME.TITLE');
      expect(result.results[0].value).toBe('首頁標題');
    });

    test('應該找到完全符合的數字', async () => {
      const result = await searcher.search('100', 'zh-tw', { threshold: 0 });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      const found = result.results.find((r) => r.path === 'HOME.SETTINGS.MAX_ITEMS');
      expect(found).toBeDefined();
      expect(found?.value).toBe(100);
    });

    test('應該找到完全符合的布林值', async () => {
      const result = await searcher.search('true', 'zh-tw', { threshold: 0 });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      const paths = result.results.map((r) => r.path);
      expect(paths).toContain('HOME.SETTINGS.ENABLE_FEATURE');
      expect(paths).toContain('ABOUT.TEAM.HIRING');
    });

    test('應該找不到部分符合的內容', async () => {
      const result = await searcher.search('首頁', 'zh-tw', { threshold: 0 });

      expect(result.success).toBe(true);
      // 完全匹配只會找到路徑中值為"首頁"的，不會找到"首頁標題"
      const exactMatch = result.results.find((r) => r.value === '首頁');
      expect(exactMatch).toBeUndefined();
    });

    test('應該區分大小寫（英文）', async () => {
      const result = await searcher.search('home page', 'en', { threshold: 0 });

      expect(result.success).toBe(true);
      // 完全匹配不應找到 "Home Page"
      expect(result.results.length).toBe(0);
    });
  });

  describe('模糊搜尋模式', () => {
    test('應該找到相似的字串 (threshold: 0.3)', async () => {
      const result = await searcher.search('首頁', 'zh-tw', { threshold: 0.3 });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      const paths = result.results.map((r) => r.path);
      expect(paths).toContain('HOME.TITLE'); // "首頁標題"
      expect(paths).toContain('HOME.SUBTITLE'); // "首頁副標題"
    });

    test('應該按分數排序結果', async () => {
      const result = await searcher.search('首頁標題', 'zh-tw', {
        threshold: 0.5,
        includeScore: true,
      });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);

      // 驗證所有結果都有分數
      result.results.forEach((item) => {
        expect(item.score).toBeDefined();
        expect(typeof item.score).toBe('number');
      });

      // 驗證結果按分數升序排列（分數越小越好）
      for (let i = 0; i < result.results.length - 1; i++) {
        expect(result.results[i].score!).toBeLessThanOrEqual(result.results[i + 1].score!);
      }
    });

    test('應該支援中文模糊搜尋', async () => {
      const result = await searcher.search('導航', 'zh-tw', { threshold: 0.4 });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      const paths = result.results.map((r) => r.path);
      expect(paths).toContain('HOME.NAV.TITLE'); // "導航選單"
    });

    test('應該支援英文模糊搜尋', async () => {
      const result = await searcher.search('home', 'en', { threshold: 0.3 });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      const paths = result.results.map((r) => r.path);
      expect(paths).toContain('HOME.TITLE'); // "Home Page"
    });

    test('高 threshold 應該返回更多結果', async () => {
      const strictResult = await searcher.search('頁', 'zh-tw', { threshold: 0.2 });
      const looseResult = await searcher.search('頁', 'zh-tw', { threshold: 0.6 });

      expect(looseResult.results.length).toBeGreaterThanOrEqual(strictResult.results.length);
    });
  });

  describe('多查詢字串 (OR 邏輯)', () => {
    test('應該回傳任一查詢匹配的結果', async () => {
      const result = await searcher.search(['首頁標題', '關於頁面'], 'zh-tw', {
        threshold: 0,
      });

      expect(result.success).toBe(true);
      expect(result.results.length).toBe(2);
      const paths = result.results.map((r) => r.path);
      expect(paths).toContain('HOME.TITLE');
      expect(paths).toContain('ABOUT.TITLE');
    });

    test('應該合併並去重結果', async () => {
      const result = await searcher.search(['首頁', '首頁'], 'zh-tw', {
        threshold: 0.3,
      });

      expect(result.success).toBe(true);
      // 驗證沒有重複的路徑
      const paths = result.results.map((r) => r.path);
      const uniquePaths = new Set(paths);
      expect(paths.length).toBe(uniquePaths.size);
    });

    test('多查詢應保留最佳分數', async () => {
      const result = await searcher.search(['首頁標題', '標題'], 'zh-tw', {
        threshold: 0.5,
        includeScore: true,
      });

      expect(result.success).toBe(true);
      const homeTitle = result.results.find((r) => r.path === 'HOME.TITLE');
      expect(homeTitle).toBeDefined();
      // 應該是完全匹配"首頁標題"的分數（接近0）
      expect(homeTitle!.score!).toBeLessThan(0.1);
    });

    test('空陣列應該回傳錯誤', async () => {
      const result = await searcher.search([], 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('結果限制', () => {
    test('應該限制結果數量', async () => {
      const result = await searcher.search('頁', 'zh-tw', {
        threshold: 0.6,
        limit: 3,
      });

      expect(result.success).toBe(true);
      expect(result.results.length).toBeLessThanOrEqual(3);
    });

    test('應該回傳總匹配數', async () => {
      const result = await searcher.search('頁', 'zh-tw', {
        threshold: 0.6,
        limit: 2,
      });

      expect(result.success).toBe(true);
      expect(result.total).toBeGreaterThanOrEqual(result.results.length);
      expect(result.results.length).toBe(2);
    });

    test('limit 為 0 應該使用預設值', async () => {
      const result = await searcher.search('首頁', 'zh-tw', {
        threshold: 0.5,
        limit: 0,
      });

      expect(result.success).toBe(true);
      // 應該返回預設的結果數量（10）
      expect(result.results.length).toBeLessThanOrEqual(10);
    });
  });

  describe('自定義 fuse.js 選項', () => {
    test('應該支援 minMatchCharLength', async () => {
      const result = await searcher.search('頁', 'zh-tw', {
        threshold: 0.5,
        minMatchCharLength: 2,
      });

      expect(result.success).toBe(true);
      // 單字元查詢配合 minMatchCharLength: 2 應該沒有結果或很少結果
    });

    test('應該支援 includeMatches', async () => {
      const result = await searcher.search('首頁', 'zh-tw', {
        threshold: 0.3,
        includeMatches: true,
      });

      expect(result.success).toBe(true);
      if (result.results.length > 0) {
        expect(result.results[0].matches).toBeDefined();
      }
    });

    test('應該支援 distance', async () => {
      const shortDistance = await searcher.search('home page', 'en', {
        threshold: 0.3,
        distance: 10,
      });

      const longDistance = await searcher.search('home page', 'en', {
        threshold: 0.3,
        distance: 100,
      });

      expect(shortDistance.success).toBe(true);
      expect(longDistance.success).toBe(true);
    });

    test('應該支援 ignoreLocation', async () => {
      const result = await searcher.search('page', 'en', {
        threshold: 0.3,
        ignoreLocation: true,
      });

      expect(result.success).toBe(true);
    });
  });

  describe('includeScore 選項', () => {
    test('includeScore: true 應該包含分數', async () => {
      const result = await searcher.search('首頁', 'zh-tw', {
        threshold: 0.3,
        includeScore: true,
      });

      expect(result.success).toBe(true);
      if (result.results.length > 0) {
        expect(result.results[0].score).toBeDefined();
      }
    });

    test('includeScore: false 應該不包含分數', async () => {
      const result = await searcher.search('首頁', 'zh-tw', {
        threshold: 0.3,
        includeScore: false,
      });

      expect(result.success).toBe(true);
      if (result.results.length > 0) {
        expect(result.results[0].score).toBeUndefined();
      }
    });

    test('預設應該包含分數', async () => {
      const result = await searcher.search('首頁', 'zh-tw', {
        threshold: 0.3,
      });

      expect(result.success).toBe(true);
      if (result.results.length > 0) {
        expect(result.results[0].score).toBeDefined();
      }
    });
  });

  describe('錯誤處理', () => {
    test('應該處理不存在的語系', async () => {
      const result = await searcher.search('test', 'fr');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('not found');
    });

    test('應該處理空查詢字串', async () => {
      const result = await searcher.search('', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('應該處理無效的 threshold 值（負數）', async () => {
      const result = await searcher.search('test', 'zh-tw', { threshold: -1 });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('應該處理無效的 threshold 值（大於 1）', async () => {
      const result = await searcher.search('test', 'zh-tw', { threshold: 1.5 });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('應該處理無效的 limit 值', async () => {
      const result = await searcher.search('test', 'zh-tw', { limit: -5 });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('特殊情況', () => {
    test('沒有匹配結果應該回傳空陣列', async () => {
      const result = await searcher.search('完全不存在的內容XYZ123', 'zh-tw', {
        threshold: 0.1,
      });

      expect(result.success).toBe(true);
      expect(result.results).toEqual([]);
      expect(result.total).toBe(0);
    });

    test('應該正確處理特殊字元', async () => {
      const result = await searcher.search('/home', 'zh-tw', { threshold: 0.3 });

      expect(result.success).toBe(true);
    });

    test('應該保留 query 在回應中', async () => {
      const query = '首頁標題';
      const result = await searcher.search(query, 'zh-tw');

      expect(result.query).toBe(query);
    });

    test('應該保留多個 query 在回應中', async () => {
      const query = ['首頁', '關於'];
      const result = await searcher.search(query, 'zh-tw');

      expect(result.query).toEqual(query);
    });

    test('應該保留 locale 在回應中', async () => {
      const result = await searcher.search('test', 'zh-tw');

      expect(result.locale).toBe('zh-tw');
    });
  });
});
