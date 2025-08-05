import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { I18nManager } from '../i18n-manager';
import { TestEnvironment } from '../../__tests__/helpers/test-environment';
import * as fs from 'fs/promises';
import * as path from 'path';

describe('I18nManager', () => {
  let manager: I18nManager;
  let testEnv: TestEnvironment;
  let testDir: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupEmpty();
    manager = new I18nManager(testDir);
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });

  describe('localeFileExists', () => {
    test('應該檢查語系檔案是否存在', async () => {
      const filePath = path.join(testDir, 'zh-tw.json');
      await fs.writeFile(filePath, JSON.stringify({ HOME: { TITLE: '首頁' } }));

      expect(await manager.localeFileExists('zh-tw')).toBe(true);
      expect(await manager.localeFileExists('en')).toBe(false);
    });
  });

  describe('readLocaleFile', () => {
    test('應該讀取語系檔案', async () => {
      const testData = { HOME: { TITLE: '首頁' } };
      const filePath = path.join(testDir, 'zh-tw.json');
      await fs.writeFile(filePath, JSON.stringify(testData));

      const result = await manager.readLocaleFile('zh-tw');
      expect(result).toEqual(testData);
    });

    test('不存在的檔案應該拋出錯誤', async () => {
      await expect(manager.readLocaleFile('notexist')).rejects.toThrow();
    });
  });

  describe('writeLocaleFile', () => {
    test('應該寫入語系檔案', async () => {
      const testData = { HOME: { TITLE: '首頁' } };
      await manager.writeLocaleFile('zh-tw', testData);

      const filePath = path.join(testDir, 'zh-tw.json');
      const content = await fs.readFile(filePath, 'utf-8');
      expect(JSON.parse(content)).toEqual(testData);
    });
  });

  describe('getSupportedLocales', () => {
    test('應該取得支援的語系列表', async () => {
      await fs.writeFile(path.join(testDir, 'zh-tw.json'), '{}');
      await fs.writeFile(path.join(testDir, 'en.json'), '{}');
      await fs.writeFile(path.join(testDir, 'ja.json'), '{}');
      await fs.writeFile(path.join(testDir, 'not-json.txt'), 'text');

      const locales = await manager.getSupportedLocales();
      expect(locales.sort()).toEqual(['en', 'ja', 'zh-tw']);
    });

    test('空目錄應該回傳空陣列', async () => {
      const locales = await manager.getSupportedLocales();
      expect(locales).toEqual([]);
    });
  });

  describe('getLocaleFilePath', () => {
    test('應該產生正確的檔案路徑', () => {
      const filePath = manager.getLocaleFilePath('zh-tw');
      expect(filePath).toBe(path.join(testDir, 'zh-tw.json'));
    });
  });
});
