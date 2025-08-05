import * as path from 'path';
import * as fs from 'fs/promises';
import type { I18nObject, Locale } from '../types/i18n-types';
import { readJsonFile, writeJsonFile, fileExists } from './file-handler.js';

export class I18nManager {
  private localesPath: string;

  constructor(localesPath?: string) {
    this.localesPath = localesPath || process.env.I18N_LOCALES_PATH || './locales';
  }

  getLocaleFilePath(locale: Locale): string {
    return path.join(this.localesPath, `${locale}.json`);
  }

  async localeFileExists(locale: Locale): Promise<boolean> {
    const filePath = this.getLocaleFilePath(locale);
    return await fileExists(filePath);
  }

  async readLocaleFile(locale: Locale): Promise<I18nObject> {
    const filePath = this.getLocaleFilePath(locale);
    return await readJsonFile(filePath);
  }

  async writeLocaleFile(locale: Locale, data: I18nObject): Promise<void> {
    const filePath = this.getLocaleFilePath(locale);
    await writeJsonFile(filePath, data);
  }

  async getSupportedLocales(): Promise<Locale[]> {
    try {
      const files = await fs.readdir(this.localesPath);
      return files
        .filter((file) => file.endsWith('.json'))
        .map((file) => path.basename(file, '.json'))
        .sort();
    } catch {
      return [];
    }
  }
}
