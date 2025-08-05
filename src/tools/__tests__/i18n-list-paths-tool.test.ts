import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { i18nListPathsTool } from '../i18n-list-paths-tool';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('i18nListPathsTool', () => {
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupLocales([
      { locale: 'zh-tw', data: commonTestData.zhTw }
    ]);
    manager = new I18nManager(testDir);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  test('應該列出根路徑的所有子路徑', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: '',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      
      // 檢查包含的路徑
      expect(data.paths).toContain('HOME.TITLE');
      expect(data.paths).toContain('HOME.SUBTITLE');
      expect(data.paths).toContain('HOME.NAV.TITLE');
      expect(data.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(data.paths).toContain('HOME.NAV.LIST.1.DESC');
      expect(data.paths).toContain('ABOUT.TITLE');
      expect(data.paths).toContain('ABOUT.CONTENT');
    }
  });

  test('應該列出指定基礎路徑的子路徑', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      
      // 應該包含 HOME 下的路徑
      expect(data.paths).toContain('HOME.TITLE');
      expect(data.paths).toContain('HOME.NAV.TITLE');
      expect(data.paths).toContain('HOME.META.TITLE');
      
      // 不應該包含其他根路徑
      expect(data.paths).not.toContain('ABOUT.TITLE');
    }
  });

  test('應該列出巢狀路徑的子路徑', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME.NAV',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      
      // 應該包含 HOME.NAV 下的路徑
      expect(data.paths).toContain('HOME.NAV.TITLE');
      expect(data.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(data.paths).toContain('HOME.NAV.LIST.1.DESC');
      
      // 不應該包含其他路徑
      expect(data.paths).not.toContain('HOME.TITLE');
      expect(data.paths).not.toContain('HOME.META.TITLE');
    }
  });

  test('應該列出陣列路徑的子路徑', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME.NAV.LIST',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      
      // 應該包含陣列項目的路徑
      expect(data.paths).toContain('HOME.NAV.LIST.0.TITLE');
      expect(data.paths).toContain('HOME.NAV.LIST.0.DESC');
      expect(data.paths).toContain('HOME.NAV.LIST.1.TITLE');
      expect(data.paths).toContain('HOME.NAV.LIST.1.DESC');
    }
  });

  test('終端路徑應該回傳空陣列', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME.TITLE',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.paths).toEqual([]);
    }
  });

  test('應該處理無效參數', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME',
      locale: ''
    }, manager);

    expect(result.isError).toBe(true);
    expect(result.content).toContain('locale is required');
  });

  test('應該處理不存在的路徑', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'NONEXISTENT',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false);
      expect(data.error).toContain('not found');
    }
  });

  test('應該處理不存在的語系', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME',
      locale: 'fr'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false);
      expect(data.error).toContain('not found');
    }
  });

  test('路徑應該按字母順序排序', async () => {
    const result = await i18nListPathsTool.handler({
      basePath: 'HOME',
      locale: 'zh-tw'
    }, manager);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.paths).toEqual([...data.paths].sort());
    }
  });
});