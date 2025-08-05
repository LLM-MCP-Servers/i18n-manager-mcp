import { describe, test, expect } from 'vitest';
import { parsePath, validatePath, normalizePath } from '../path-utils';

describe('path-utils', () => {
  describe('parsePath', () => {
    test('應該解析簡單的路徑', () => {
      const result = parsePath('HOME.TITLE');
      expect(result).toEqual(['HOME', 'TITLE']);
    });

    test('應該解析巢狀路徑', () => {
      const result = parsePath('HOME.NAV.LIST.TITLE');
      expect(result).toEqual(['HOME', 'NAV', 'LIST', 'TITLE']);
    });

    test('應該解析包含陣列索引的路徑', () => {
      const result = parsePath('HOME.NAV.LIST.0.TITLE');
      expect(result).toEqual(['HOME', 'NAV', 'LIST', '0', 'TITLE']);
    });

    test('應該處理數字索引', () => {
      const result = parsePath('LIST.123.ITEM');
      expect(result).toEqual(['LIST', '123', 'ITEM']);
    });

    test('應該處理空字串', () => {
      const result = parsePath('');
      expect(result).toEqual([]);
    });

    test('應該處理單一屬性', () => {
      const result = parsePath('HOME');
      expect(result).toEqual(['HOME']);
    });
  });

  describe('validatePath', () => {
    test('應該驗證有效路徑', () => {
      expect(validatePath('HOME.TITLE')).toBe(true);
      expect(validatePath('HOME.NAV.LIST.0.TITLE')).toBe(true);
      expect(validatePath('HOME')).toBe(true);
    });

    test('應該拒絕無效路徑', () => {
      expect(validatePath('')).toBe(false);
      expect(validatePath('HOME.')).toBe(false);
      expect(validatePath('.HOME')).toBe(false);
      expect(validatePath('HOME..TITLE')).toBe(false);
      expect(validatePath('HOME.TITLE.')).toBe(false);
    });

    test('應該拒絕包含特殊字符的路徑', () => {
      expect(validatePath('HOME.TI@TLE')).toBe(false);
      expect(validatePath('HOME.TI-TLE')).toBe(false);
      expect(validatePath('HOME.TI TLE')).toBe(false);
    });
  });

  describe('normalizePath', () => {
    test('應該正規化路徑', () => {
      expect(normalizePath('HOME.TITLE')).toBe('HOME.TITLE');
      expect(normalizePath('home.title')).toBe('HOME.TITLE');
      expect(normalizePath('Home.Title')).toBe('HOME.TITLE');
    });

    test('應該保持數字索引', () => {
      expect(normalizePath('HOME.LIST.0.TITLE')).toBe('HOME.LIST.0.TITLE');
      expect(normalizePath('home.list.123.title')).toBe('HOME.LIST.123.TITLE');
    });
  });
});
