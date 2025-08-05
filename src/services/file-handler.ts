import * as fs from 'fs/promises';
import * as path from 'path';
import type { I18nObject } from '../types/i18n-types';

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function readJsonFile(filePath: string): Promise<I18nObject> {
  const content = await fs.readFile(filePath, 'utf-8');

  if (content.trim() === '') {
    throw new Error('File is empty');
  }

  return JSON.parse(content) as I18nObject;
}

export async function writeJsonFile(filePath: string, data: I18nObject): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  const jsonContent = JSON.stringify(data, null, 2);
  await fs.writeFile(filePath, jsonContent, 'utf-8');
}
