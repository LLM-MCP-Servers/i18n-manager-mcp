import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { i18nGetTool } from '../i18n-get-tool';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('i18nGetTool', () => {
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

  test('應該正確讀取單一語系的值', async () => {
    const result = await i18nGetTool.handler(
      {
        path: 'HOME.TITLE',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      // 精簡格式：直接回傳值
      expect(data).toBe('首頁');
    }
  });

  test('應該正確讀取多語系的值', async () => {
    const result = await i18nGetTool.handler(
      {
        path: 'HOME.TITLE',
        locale: ['zh-tw', 'en'],
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      // 精簡格式：{locale: value}
      expect(data.success).toBe(true);
      expect(data.results['zh-tw']).toBe('首頁');
      expect(data.results['en']).toBe('Home');
    }
  });

  test('應該處理無效參數', async () => {
    const result = await i18nGetTool.handler(
      {
        path: '',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(true);
    expect(result.content).toContain('path is required');
  });

  test('應該處理不存在的語系', async () => {
    const result = await i18nGetTool.handler(
      {
        path: 'HOME.TITLE',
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
});
