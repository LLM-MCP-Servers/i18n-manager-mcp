/**
 * 將 locale 參數正規化為字串或字串陣列
 * 處理 Claude Code 將 oneOf 類型參數字串化的問題
 */
export function normalizeLocales(locale: string | string[]): string | string[] {
  // 如果已經是陣列，直接返回
  if (Array.isArray(locale)) {
    return locale;
  }

  // 如果是字串，檢查是否為 JSON 字串化的陣列
  if (typeof locale === 'string') {
    const trimmed = locale.trim();
    
    // 檢查是否為 JSON 陣列格式
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          // 確保陣列中的所有元素都是字串
          if (parsed.every(item => typeof item === 'string')) {
            return parsed;
          }
        }
      } catch (error) {
        // JSON 解析失敗，當作普通字串處理
      }
    }
    
    // 普通字串，直接返回
    return locale;
  }

  throw new Error(`Invalid locale type: ${typeof locale}`);
}