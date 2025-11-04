import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { I18nReader } from '../i18n-reader';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('I18nReader', () => {
  let reader: I18nReader;
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupLocales([
      { locale: 'zh-tw', data: commonTestData.zhTw },
      { locale: 'en', data: commonTestData.en },
    ]);
    manager = new I18nManager(testDir);
    reader = new I18nReader(manager);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('get', () => {
    test('應該讀取簡單路徑的值', async () => {
      const result = await reader.get('HOME.TITLE', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.data).toBe('首頁');
      expect(result.path).toBe('HOME.TITLE');
      expect(result.locale).toBe('zh-tw');
    });

    test('應該讀取巢狀路徑的值', async () => {
      const result = await reader.get('HOME.NAV.LIST.0.TITLE', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.data).toBe('項目1');
    });

    test('應該讀取物件類型的值', async () => {
      const result = await reader.get('HOME.NAV', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        TITLE: '導航',
        LIST: [
          { TITLE: '項目1', DESC: '描述1' },
          { TITLE: '項目2', DESC: '描述2' },
        ],
      });
    });

    test('不存在的路徑應該回傳失敗', async () => {
      const result = await reader.get('NONEXISTENT.PATH', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    test('不存在的語系應該回傳失敗', async () => {
      const result = await reader.get('HOME.TITLE', 'fr');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    test('無效的陣列索引應該回傳失敗', async () => {
      const result = await reader.get('HOME.NAV.LIST.999.TITLE', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });
  });

  describe('getMultiLocale', () => {
    test('應該讀取多語系的值', async () => {
      const result = await reader.getMultiLocale('HOME.TITLE', ['zh-tw', 'en']);

      expect(result.success).toBe(true);
      // 精簡格式：成功直接回傳值
      expect(result.results).toEqual({
        'zh-tw': '首頁',
        en: 'Home',
      });
    });

    test('部分語系不存在應該正確處理', async () => {
      const result = await reader.getMultiLocale('HOME.TITLE', ['zh-tw', 'fr']);

      expect(result.success).toBe(false);
      // 精簡格式：成功回傳值，失敗回傳 { error: string }
      expect(result.results['zh-tw']).toBe('首頁');
      expect(result.results['fr']).toHaveProperty('error');
      expect(result.results['fr']).toMatchObject({ error: expect.any(String) });
    });
  });
});
