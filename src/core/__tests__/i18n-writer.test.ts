import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { I18nWriter } from '../i18n-writer';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('I18nWriter', () => {
  let writer: I18nWriter;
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
    writer = new I18nWriter(manager);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('set', () => {
    test('應該設定簡單路徑的值', async () => {
      const result = await writer.set('HOME.SUBTITLE', '副標題', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.path).toBe('HOME.SUBTITLE');
      expect(result.locale).toBe('zh-tw');

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.SUBTITLE).toBe('副標題');
    });

    test('應該覆蓋現有路徑的值', async () => {
      const result = await writer.set('HOME.TITLE', '新首頁', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.TITLE).toBe('新首頁');
    });

    test('應該設定巢狀路徑的值', async () => {
      const result = await writer.set('HOME.META.DESCRIPTION', '首頁描述', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.META.DESCRIPTION).toBe('首頁描述');
    });

    test('應該設定陣列項目的值', async () => {
      const result = await writer.set('HOME.NAV.LIST.0.TITLE', '新項目1', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.NAV.LIST[0].TITLE).toBe('新項目1');
    });

    test('應該擴展陣列長度', async () => {
      const result = await writer.set('HOME.NAV.LIST.5.TITLE', '第六項', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.NAV.LIST[5].TITLE).toBe('第六項');
      expect(data.HOME.NAV.LIST.length).toBe(6);
    });

    test('應該設定物件類型的值', async () => {
      const objectValue = { TITLE: '新區塊', DESC: '區塊描述' };
      const result = await writer.set('HOME.NEW_SECTION', objectValue, 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.NEW_SECTION).toEqual(objectValue);
    });

    test('不存在的語系應該建立新檔案', async () => {
      const result = await writer.set('HOME.TITLE', 'Home', 'en');

      expect(result.success).toBe(true);

      // 驗證檔案被建立
      const exists = await manager.localeFileExists('en');
      expect(exists).toBe(true);

      const data = await manager.readLocaleFile('en');
      expect(data.HOME.TITLE).toBe('Home');
    });

    test('無效路徑應該回傳失敗', async () => {
      const result = await writer.set('INVALID..PATH', '值', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid path');
    });
  });

  describe('setMultiLocale', () => {
    test('應該設定多語系的值', async () => {
      const result = await writer.setMultiLocale('HOME.SUBTITLE', '副標題', ['zh-tw', 'en']);

      expect(result.success).toBe(true);
      // 精簡格式：成功直接回傳值
      expect(result.results['zh-tw']).toBe('副標題');
      expect(result.results['en']).toBe('副標題');

      // 驗證兩個檔案都被更新
      const zhData = await manager.readLocaleFile('zh-tw');
      const enData = await manager.readLocaleFile('en');
      expect(zhData.HOME.SUBTITLE).toBe('副標題');
      expect(enData.HOME.SUBTITLE).toBe('副標題');
    });
  });
});
