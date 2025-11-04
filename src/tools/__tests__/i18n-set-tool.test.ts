import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { i18nSetTool } from '../i18n-set-tool';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('i18nSetTool', () => {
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

  test('應該正確設定單一語系的值', async () => {
    const result = await i18nSetTool.handler(
      {
        path: 'HOME.NEW_FIELD',
        value: '新欄位',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      // 精簡格式：set 成功回傳設定的值
      expect(data).toBe('新欄位');
    }

    // 驗證實際檔案內容
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).NEW_FIELD).toBe('新欄位');
  });

  test('應該正確設定多語系的值', async () => {
    const result = await i18nSetTool.handler(
      {
        path: 'HOME.NEW_FIELD',
        value: '新欄位',
        locale: ['zh-tw', 'en'],
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      // 精簡格式：多語系操作回傳設定的值
      expect(data.success).toBe(true);
      expect(data.results['zh-tw']).toBe('新欄位');
      expect(data.results['en']).toBe('新欄位');
    }

    // 驗證實際檔案內容
    const zhData = await manager.readLocaleFile('zh-tw');
    const enData = await manager.readLocaleFile('en');
    expect((zhData.HOME as any).NEW_FIELD).toBe('新欄位');
    expect((enData.HOME as any).NEW_FIELD).toBe('新欄位');
  });

  test('應該設定物件類型的值', async () => {
    const objectValue = { TITLE: '標題', DESC: '描述' };
    const result = await i18nSetTool.handler(
      {
        path: 'HOME.NEW_SECTION',
        value: objectValue,
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      // 精簡格式：set 成功回傳設定的值
      expect(data).toEqual(objectValue);
    }

    // 驗證實際檔案內容
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).NEW_SECTION).toEqual(objectValue);
  });

  test('應該處理無效參數', async () => {
    const result = await i18nSetTool.handler(
      {
        path: '',
        value: '值',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(true);
    expect(result.content).toContain('path is required');
  });

  test('應該處理無效路徑', async () => {
    const result = await i18nSetTool.handler(
      {
        path: 'INVALID..PATH',
        value: '值',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      // 精簡格式：失敗回傳 { error: string }
      expect(data).toHaveProperty('error');
      expect(data.error).toContain('Invalid path');
    }
  });

  test('應該處理缺少 value 參數', async () => {
    const result = await i18nSetTool.handler(
      // @ts-expect-error 這邊是為了測試錯誤
      {
        path: 'HOME.TITLE',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(true);
    expect(result.content).toContain('value is required');
  });
});
