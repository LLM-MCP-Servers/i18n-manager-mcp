import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { readJsonFile, writeJsonFile, fileExists } from '../file-handler';
import { TestEnvironment } from '../../__tests__/helpers/test-environment';
import * as fs from 'fs/promises';
import * as path from 'path';

describe('file-handler', () => {
  let testEnv: TestEnvironment;
  let testDir: string;
  let testFile: string;

  beforeEach(async () => {
    testEnv = new TestEnvironment();
    testDir = await testEnv.setupEmpty();
    testFile = path.join(testDir, 'test.json');
  });

  afterEach(async () => {
    await testEnv.cleanup();
  });


  describe('fileExists', () => {
    test('應該檢查檔案是否存在', async () => {
      await fs.writeFile(testFile, '{}');
      expect(await fileExists(testFile)).toBe(true);
      expect(await fileExists(testFile + '.notexist')).toBe(false);
    });
  });

  describe('readJsonFile', () => {
    test('應該讀取有效的 JSON 檔案', async () => {
      const testData = { HOME: { TITLE: '首頁' } };
      await fs.writeFile(testFile, JSON.stringify(testData));
      
      const result = await readJsonFile(testFile);
      expect(result).toEqual(testData);
    });

    test('應該處理不存在的檔案', async () => {
      await expect(readJsonFile(testFile + '.notexist')).rejects.toThrow();
    });

    test('應該處理無效的 JSON', async () => {
      await fs.writeFile(testFile, 'invalid json');
      await expect(readJsonFile(testFile)).rejects.toThrow();
    });

    test('應該處理空檔案', async () => {
      await fs.writeFile(testFile, '');
      await expect(readJsonFile(testFile)).rejects.toThrow();
    });
  });

  describe('writeJsonFile', () => {
    test('應該寫入 JSON 檔案', async () => {
      const testData = { HOME: { TITLE: '首頁' } };
      await writeJsonFile(testFile, testData);
      
      const content = await fs.readFile(testFile, 'utf-8');
      expect(JSON.parse(content)).toEqual(testData);
    });

    test('應該建立不存在的目錄', async () => {
      const nestedFile = path.join(testDir, 'nested', 'deep', 'test.json');
      const testData = { test: 'data' };
      
      await writeJsonFile(nestedFile, testData);
      
      const content = await fs.readFile(nestedFile, 'utf-8');
      expect(JSON.parse(content)).toEqual(testData);
    });

    test('應該格式化 JSON 輸出', async () => {
      const testData = { HOME: { TITLE: '首頁' } };
      await writeJsonFile(testFile, testData);
      
      const content = await fs.readFile(testFile, 'utf-8');
      expect(content).toContain('  '); // 檢查是否有縮排
    });
  });
});