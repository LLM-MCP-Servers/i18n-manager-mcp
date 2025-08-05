import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { I18nPathLister } from '../i18n-path-lister';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('I18nPathLister', () => {
  let lister: I18nPathLister;
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupLocales([{ locale: 'zh-tw', data: commonTestData.zhTw }]);
    manager = new I18nManager(testDir);
    lister = new I18nPathLister(manager);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('listPaths', () => {
    test('應該列出根路徑的所有子路徑', async () => {
      const result = await lister.listPaths('', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.paths).toContain('HOME.TITLE');
      expect(result.paths).toContain('HOME.SUBTITLE');
      expect(result.paths).toContain('HOME.NAV.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.0.DESC');
      expect(result.paths).toContain('HOME.NAV.LIST.1.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.1.DESC');
      expect(result.paths).toContain('HOME.META.TITLE');
      expect(result.paths).toContain('HOME.META.DESC');
      expect(result.paths).toContain('ABOUT.TITLE');
      expect(result.paths).toContain('ABOUT.CONTENT');
    });

    test('應該列出指定路徑的子路徑', async () => {
      const result = await lister.listPaths('HOME', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.paths).toContain('HOME.TITLE');
      expect(result.paths).toContain('HOME.SUBTITLE');
      expect(result.paths).toContain('HOME.NAV.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(result.paths).toContain('HOME.META.TITLE');

      // 不應該包含其他根路徑
      expect(result.paths).not.toContain('ABOUT.TITLE');
    });

    test('應該列出巢狀路徑的子路徑', async () => {
      const result = await lister.listPaths('HOME.NAV', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.paths).toContain('HOME.NAV.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.0.DESC');
      expect(result.paths).toContain('HOME.NAV.LIST.1.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.1.DESC');

      // 不應該包含其他路徑
      expect(result.paths).not.toContain('HOME.TITLE');
      expect(result.paths).not.toContain('HOME.META.TITLE');
    });

    test('應該列出陣列路徑的子路徑', async () => {
      const result = await lister.listPaths('HOME.NAV.LIST', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.0.DESC');
      expect(result.paths).toContain('HOME.NAV.LIST.1.TITLE');
      expect(result.paths).toContain('HOME.NAV.LIST.1.DESC');

      // 不應該包含陣列本身
      expect(result.paths).not.toContain('HOME.NAV.LIST');
    });

    test('終端路徑應該回傳空陣列', async () => {
      const result = await lister.listPaths('HOME.TITLE', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.paths).toEqual([]);
    });

    test('不存在的路徑應該回傳失敗', async () => {
      const result = await lister.listPaths('NONEXISTENT', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    test('不存在的語系應該回傳失敗', async () => {
      const result = await lister.listPaths('HOME', 'fr');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    test('無效路徑應該回傳失敗', async () => {
      const result = await lister.listPaths('INVALID..PATH', 'zh-tw');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid path');
    });

    test('路徑應該按字母順序排序', async () => {
      const result = await lister.listPaths('HOME', 'zh-tw');

      expect(result.success).toBe(true);
      expect(result.paths).toEqual([...result.paths].sort());
    });
  });
});
