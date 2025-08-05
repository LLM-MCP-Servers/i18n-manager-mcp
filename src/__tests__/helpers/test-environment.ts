/**
 * Test helper utilities for i18n MCP tests
 */

import { tmpdir } from 'os';
import { join } from 'path';
import { mkdir, writeFile, rm } from 'fs/promises';
import { I18nObject } from '../../types/i18n-types';

export interface TestLocaleData {
  locale: string;
  data: I18nObject;
}

/**
 * Create a temporary test environment with mock i18n files
 */
export class TestEnvironment {
  private tempDir: string;

  constructor() {
    // 使用更隨機的目錄名稱避免衝突
    const randomId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    this.tempDir = join(tmpdir(), `i18n-mcp-test-${randomId}`);
  }

  /**
   * Setup test locale files
   */
  async setupLocales(locales: TestLocaleData[]): Promise<string> {
    // Create temp directory
    await mkdir(this.tempDir, { recursive: true });

    // Create test locale files
    for (const { locale, data } of locales) {
      const filePath = join(this.tempDir, `${locale}.json`);
      await writeFile(filePath, JSON.stringify(data, null, 2));
    }

    return this.tempDir;
  }

  /**
   * Setup empty test directory
   */
  async setupEmpty(): Promise<string> {
    await mkdir(this.tempDir, { recursive: true });
    return this.tempDir;
  }

  /**
   * Cleanup test environment
   */
  async cleanup(): Promise<void> {
    try {
      await rm(this.tempDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors in tests
    }
  }

  /**
   * Get the temp directory path
   */
  getTempDir(): string {
    return this.tempDir;
  }

  /**
   * Get locale file path
   */
  getLocaleFilePath(locale: string): string {
    return join(this.tempDir, `${locale}.json`);
  }
}

/**
 * Common test data for i18n tests
 */
export const commonTestData = {
  zhTw: {
    HOME: {
      TITLE: '首頁',
      SUBTITLE: '副標題',
      NAV: {
        TITLE: '導航',
        LIST: [
          { TITLE: '項目1', DESC: '描述1' },
          { TITLE: '項目2', DESC: '描述2' },
        ],
      },
      META: {
        TITLE: 'Meta Title',
        DESC: 'Meta Description',
      },
    },
    ABOUT: {
      TITLE: '關於我們',
      CONTENT: '內容',
    },
  },

  en: {
    HOME: {
      TITLE: 'Home',
      SUBTITLE: 'Subtitle',
      NAV: {
        TITLE: 'Navigation',
        LIST: [
          { TITLE: 'Item 1', DESC: 'Description 1' },
          { TITLE: 'Item 2', DESC: 'Description 2' },
        ],
      },
      META: {
        TITLE: 'Meta Title',
        DESC: 'Meta Description',
      },
    },
    ABOUT: {
      TITLE: 'About Us',
      CONTENT: 'Content',
    },
  },
};
