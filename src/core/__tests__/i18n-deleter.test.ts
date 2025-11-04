import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { I18nDeleter } from '../i18n-deleter';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('I18nDeleter', () => {
  let deleter: I18nDeleter;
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
    deleter = new I18nDeleter(manager);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('delete', () => {
    test('應該刪除簡單路徑的值', async () => {
      const result = await deleter.delete('HOME.SUBTITLE', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.path).toBe('HOME.SUBTITLE');
      expect(result.locale).toBe('zh-tw');

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.SUBTITLE).toBeUndefined();
      expect(data.HOME.TITLE).toBe('首頁'); // 其他值不受影響
    });

    test('應該刪除巢狀路徑的值', async () => {
      const result = await deleter.delete('HOME.META.DESC', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.META.DESC).toBeUndefined();
      expect(data.HOME.META.TITLE).toBe('Meta Title'); // 同層其他值不受影響
    });

    test('應該刪除整個物件', async () => {
      const result = await deleter.delete('HOME.META', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.META).toBeUndefined();
      expect(data.HOME.TITLE).toBe('首頁'); // 其他值不受影響
    });

    test('應該刪除陣列項目', async () => {
      const result = await deleter.delete('HOME.NAV.LIST.0', 'zh-tw');

      expect(result.success).toBe(true);

      // 驗證檔案內容
      const data = await manager.readLocaleFile('zh-tw');
      expect(data.HOME.NAV.LIST[0]).toBeNull(); // lodash unset 將陣列項目設為 null
      expect(data.HOME.NAV.LIST[1]).toEqual({ TITLE: '項目2', DESC: '描述2' }); // 其他項目不受影響
    });

    test('不存在的路徑應該回傳失敗', async () => {
      const result = await deleter.delete('NONEXISTENT.PATH', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    test('不存在的語系應該回傳失敗', async () => {
      const result = await deleter.delete('HOME.TITLE', 'fr');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    test('無效路徑應該回傳失敗', async () => {
      const result = await deleter.delete('INVALID..PATH', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid path');
    });
  });

  describe('deleteMultiLocale', () => {
    test('應該刪除多語系的值', async () => {
      const result = await deleter.deleteMultiLocale('HOME.SUBTITLE', ['zh-tw', 'en']);

      expect(result.success).toBe(true);
      // 精簡格式：成功回傳 true
      expect(result.results['zh-tw']).toBe(true);
      expect(result.results['en']).toBe(true);

      // 驗證兩個檔案都被更新
      const zhData = await manager.readLocaleFile('zh-tw');
      const enFileData = await manager.readLocaleFile('en');
      expect(zhData.HOME.SUBTITLE).toBeUndefined();
      expect(enFileData.HOME.SUBTITLE).toBeUndefined();
    });
  });
});
