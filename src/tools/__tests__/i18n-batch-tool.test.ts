import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { i18nBatchTool } from '../i18n-batch-tool';
import { I18nManager } from '../../services/i18n-manager';
import { TestEnvironment, commonTestData } from '../../__tests__/helpers/test-environment';

describe('i18nBatchTool', () => {
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupLocales([{ locale: 'zh-tw', data: commonTestData.zhTw }]);
    manager = new I18nManager(testDir);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  test('應該處理混合批量操作', async () => {
    const result = await i18nBatchTool.handler(
      {
        operations: [
          { type: 'get', path: 'HOME.TITLE' },
          { type: 'set', path: 'HOME.NEW_FIELD', value: '新欄位' },
          { type: 'delete', path: 'HOME.SUBTITLE' },
        ],
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      expect(result.content[0].type).toBe('text');
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results).toHaveLength(3);

      // 檢查操作結果
      expect(data.results[0].operation.type).toBe('get');
      expect(data.results[0].result.success).toBe(true);
      expect(data.results[0].result.data).toBe('首頁');

      expect(data.results[1].operation.type).toBe('set');
      expect(data.results[1].result.success).toBe(true);

      expect(data.results[2].operation.type).toBe('delete');
      expect(data.results[2].result.success).toBe(true);
    }

    // 驗證檔案內容變更
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).NEW_FIELD).toBe('新欄位');
    expect((fileData.HOME as any).SUBTITLE).toBeUndefined();
  });

  test('應該處理單一類型批量操作', async () => {
    const result = await i18nBatchTool.handler(
      {
        operations: [
          { type: 'set', path: 'HOME.FIELD1', value: '值1' },
          { type: 'set', path: 'HOME.FIELD2', value: '值2' },
          { type: 'set', path: 'HOME.FIELD3', value: '值3' },
        ],
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results).toHaveLength(3);

      // 所有操作都應該成功
      data.results.forEach((item: any, index: number) => {
        expect(item.operation.type).toBe('set');
        expect(item.result.success).toBe(true);
        expect(item.operation.path).toBe(`HOME.FIELD${index + 1}`);
      });
    }

    // 驗證檔案內容
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).FIELD1).toBe('值1');
    expect((fileData.HOME as any).FIELD2).toBe('值2');
    expect((fileData.HOME as any).FIELD3).toBe('值3');
  });

  test('應該處理空操作陣列', async () => {
    const result = await i18nBatchTool.handler(
      {
        operations: [],
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results).toHaveLength(0);
    }
  });

  test('應該處理部分失敗的操作', async () => {
    const result = await i18nBatchTool.handler(
      {
        operations: [
          { type: 'get', path: 'HOME.TITLE' }, // 成功
          { type: 'get', path: 'NONEXISTENT.PATH' }, // 失敗
          { type: 'set', path: 'HOME.NEW_FIELD', value: '新值' }, // 成功
        ],
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false); // 有部分失敗
      expect(data.results).toHaveLength(3);

      // 第一個操作成功
      expect(data.results[0].result.success).toBe(true);
      expect(data.results[0].result.data).toBe('首頁');

      // 第二個操作失敗
      expect(data.results[1].result.success).toBe(false);
      expect(data.results[1].result.error).toContain('Path not found');

      // 第三個操作成功
      expect(data.results[2].result.success).toBe(true);
    }
  });

  test('應該處理無效參數', async () => {
    const result = await i18nBatchTool.handler(
      {
        operations: [{ type: 'get', path: 'HOME.TITLE' }],
        locale: '',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false);
      expect(data.results[0].result.success).toBe(false);
      expect(data.results[0].result.error).toContain('No locale specified');
    }
  });

  test('應該處理缺少 operations 參數', async () => {
    const result = await i18nBatchTool.handler(
      // @ts-expect-error 這邊是為了測試缺少參數
      {
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(true);
    expect(result.content).toContain('operations is required');
  });

  test('應該處理無效的 operations 類型', async () => {
    const result = await i18nBatchTool.handler(
      {
        // @ts-expect-error 這邊是為了測試參數錯誤
        operations: 'invalid',
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(true);
    expect(result.content).toContain('operations must be an array');
  });

  test('應該處理複雜的物件值設定', async () => {
    const complexValue = {
      TITLE: '複雜標題',
      ITEMS: ['項目1', '項目2'],
      META: { DESC: '描述', COUNT: 42 },
    };

    const result = await i18nBatchTool.handler(
      {
        operations: [
          { type: 'set', path: 'HOME.COMPLEX_SECTION', value: complexValue },
          { type: 'get', path: 'HOME.COMPLEX_SECTION.TITLE' },
        ],
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results[1].result.data).toBe('複雜標題');
    }

    // 驗證檔案內容
    const fileData = await manager.readLocaleFile('zh-tw');
    expect((fileData.HOME as any).COMPLEX_SECTION).toEqual(complexValue);
  });

  test('應該支援操作級別的 locale 覆蓋', async () => {
    // 設置兩種語系檔案
    await testEnv.setupLocales([
      { locale: 'zh-tw', data: commonTestData.zhTw },
      { locale: 'en', data: commonTestData.en },
    ]);

    const result = await i18nBatchTool.handler(
      {
        operations: [
          { type: 'get', path: 'HOME.TITLE' }, // 使用全域 locale (zh-tw)
          { type: 'get', path: 'HOME.TITLE', locale: 'en' }, // 操作級別覆蓋為 en
          { type: 'set', path: 'HOME.TEST_FIELD', value: 'Test Value', locale: 'en' },
        ],
        locale: 'zh-tw',
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results).toHaveLength(3);

      // 第一個操作使用 zh-tw
      expect(data.results[0].result.data).toBe('首頁');

      // 第二個操作使用 en
      expect(data.results[1].result.data).toBe('Home');

      // 第三個操作設定到 en
      expect(data.results[2].result.success).toBe(true);
    }

    // 驗證 en 檔案被更新
    const enData = await manager.readLocaleFile('en');
    expect((enData.HOME as any).TEST_FIELD).toBe('Test Value');
  });

  test('應該支援多語系操作', async () => {
    // 設置兩種語系檔案
    await testEnv.setupLocales([
      { locale: 'zh-tw', data: commonTestData.zhTw },
      { locale: 'en', data: commonTestData.en },
    ]);

    const result = await i18nBatchTool.handler(
      {
        operations: [
          { type: 'get', path: 'HOME.TITLE', locale: ['zh-tw', 'en'] },
          { type: 'set', path: 'HOME.MULTI_FIELD', value: 'Multi Value', locale: ['zh-tw', 'en'] },
        ],
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(true);
      expect(data.results).toHaveLength(2);

      // 檢查多語系 get 結果
      expect(data.results[0].result.success).toBe(true);
      expect(data.results[0].result.data.results).toHaveProperty('zh-tw');
      expect(data.results[0].result.data.results).toHaveProperty('en');

      // 檢查多語系 set 結果
      expect(data.results[1].result.success).toBe(true);
    }

    // 驗證兩個檔案都被更新
    const zhData = await manager.readLocaleFile('zh-tw');
    const enData = await manager.readLocaleFile('en');
    expect((zhData.HOME as any).MULTI_FIELD).toBe('Multi Value');
    expect((enData.HOME as any).MULTI_FIELD).toBe('Multi Value');
  });

  test('應該處理沒有 locale 的情況', async () => {
    const result = await i18nBatchTool.handler(
      {
        operations: [{ type: 'get', path: 'HOME.TITLE' }],
      },
      manager,
    );

    expect(result.isError).toBe(false);
    if (!result.isError) {
      const data = JSON.parse(result.content[0].text);
      expect(data.success).toBe(false);
      expect(data.results).toHaveLength(1);
      expect(data.results[0].result.success).toBe(false);
      expect(data.results[0].result.error).toContain('No locale specified');
    }
  });
});
