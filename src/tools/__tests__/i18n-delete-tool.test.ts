import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { i18nDeleteTool } from '../i18n-delete-tool';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('i18nDeleteTool', () => {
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
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  test('應該正確刪除單一語系的值', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: 'HOME.SUBTITLE',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.path).toBe('HOME.SUBTITLE');
      expect(data.locale).toBe('zh-tw');
    }

    // 驗證實際檔案內容
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).SUBTITLE).toBeUndefined();
    expect((fileData.HOME as any).TITLE).toBe('首頁'); // 其他值不受影響
  });

  test('應該正確刪除多語系的值', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: 'HOME.SUBTITLE',
        locale: ['zh-tw', 'en'],
      },
      manager,
    );

    console.log('🚀 ~ i18n-delete-tool.test.ts:52 ~ result:', result);

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results['zh-tw'].success).toBe(true);
      expect(data.results['en'].success).toBe(true);
    }

    // 驗證實際檔案內容
    const zhData = await manager.readLocaleFile('zh-tw');
    const enData = await manager.readLocaleFile('en');
    expect((zhData.HOME as any).SUBTITLE).toBeUndefined();
    expect((enData.HOME as any).SUBTITLE).toBeUndefined();
  });

  test('應該刪除巢狀物件', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: 'HOME.META',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
    }

    // 驗證實際檔案內容
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).META).toBeUndefined();
    expect((fileData.HOME as any).TITLE).toBe('首頁'); // 其他值不受影響
  });

  test('應該刪除陣列項目', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: 'HOME.NAV.LIST.0',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
    }

    // 驗證實際檔案內容 (lodash unset 會將陣列項目設為 null)
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).NAV.LIST[0]).toBeNull();
    expect((fileData.HOME as any).NAV.LIST[1]).toEqual({ TITLE: '項目2', DESC: '描述2' });
  });

  test('應該處理無效參數', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: '',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(true);
    expect(result.content).toContain('path is required');
  });

  test('應該處理不存在的路徑', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: 'NONEXISTENT.PATH',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false);
      expect(data.error).toContain('not found');
    }
  });

  test('應該處理不存在的語系', async () => {
    const result = await i18nDeleteTool.handler(
      {
        path: 'HOME.TITLE',
        locale: 'fr',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false);
      expect(data.error).toContain('not found');
    }
  });
});
