import _ from 'lodash';
import { I18nManager } from '../services/i18n-manager.js';
import { parsePath, validatePath } from '../services/path-utils.js';
import type { PathListResult, I18nPath, Locale, I18nValue } from '../types/i18n-types';

export class I18nPathLister {
  constructor(private manager: I18nManager) {}

  async listPaths(basePath: I18nPath, locale: Locale): Promise<PathListResult> {
    try {
      if (basePath && !validatePath(basePath)) {
        return {
          success: false,
          paths: [],
          error: `Invalid path: ${basePath}`,
        };
      }

      const exists = await this.manager.localeFileExists(locale);
      if (!exists) {
        return {
          success: false,
          paths: [],
          error: `Locale file not found: ${locale}`,
        };
      }

      const data = await this.manager.readLocaleFile(locale);
      let targetData: I18nValue = data;

      // 如果有基礎路徑，先定位到該路徑
      if (basePath) {
        const pathSegments = parsePath(basePath);
        targetData = _.get(data, pathSegments);

        if (targetData === undefined) {
          return {
            success: false,
            paths: [],
            error: `Path not found: ${basePath}`,
          };
        }
      }

      // 收集所有路徑
      const paths: string[] = [];

      // 如果目標是終端值（不是物件或陣列），回傳空陣列
      if (typeof targetData !== 'object' || targetData === null) {
        return {
          success: true,
          paths: [],
        };
      }

      this.collectPaths(targetData, basePath, paths);

      return {
        success: true,
        paths: paths.sort(),
      };
    } catch (error) {
      return {
        success: false,
        paths: [],
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private collectPaths(value: I18nValue, currentPath: string, paths: string[]): void {
    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        // 處理陣列
        value.forEach((item, index) => {
          const newPath = currentPath ? `${currentPath}.${index}` : String(index);
          this.collectPaths(item, newPath, paths);
        });
      } else {
        // 處理物件
        Object.keys(value).forEach((key) => {
          const newPath = currentPath ? `${currentPath}.${key}` : key;
          this.collectPaths(value[key], newPath, paths);
        });
      }
    } else {
      // 終端值，加入路徑列表
      if (currentPath) {
        paths.push(currentPath);
      }
    }
  }
}
