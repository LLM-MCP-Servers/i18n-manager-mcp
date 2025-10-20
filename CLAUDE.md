# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案概述

這是一個 i18n Manager MCP 專案，專為管理國際化翻譯檔案設計的 MCP (Model Context Protocol) 服務器。主要解決 LLM 難以處理大型 i18n 檔案的問題，透過路徑式存取方式（如 `HOME.NAV.LIST.0.TITLE`）提供精確的翻譯內容操作。

## 開發命令

### 建置與開發
```bash
npm run build          # 編譯 TypeScript
npm run dev            # 監控模式編譯
npm run prepare        # 建置前置準備
```

### 測試
```bash
npm test               # 執行所有測試
npm run test:watch     # 監控模式測試
npm run test:coverage  # 生成覆蓋率報告
vitest run src/services/__tests__/file-handler.test.ts  # 執行單一測試檔案
```

### 程式碼品質
```bash
npm run lint           # ESLint 檢查
npm run lint:fix       # 自動修正 ESLint 問題
npm run prettier       # 格式化程式碼
npm run typecheck      # TypeScript 類型檢查
```

## 專案架構

### 分層設計
專案採用清晰的分層架構，由底層到頂層：

1. **types/** - TypeScript 類型定義
2. **services/** - 基礎服務層（檔案操作、路徑解析）
3. **core/** - 核心業務邏輯層（讀取、寫入、刪除等操作）
4. **tools/** - MCP 工具層（對外 API 介面）

### 核心模組

**types/i18n-types.ts**
- 定義完整的類型系統，包含 `I18nValue`、操作結果、錯誤處理等
- 提供自定義 `I18nError` 類別和錯誤代碼常數
- 所有模組的類型契約基礎

**services/ 層**
- `path-utils.ts`: 路徑解析工具（如 `HOME.NAV.LIST.0` 的解析）
- `file-handler.ts`: JSON 檔案讀寫操作
- `i18n-manager.ts`: 管理多語系檔案的統一介面

**core/ 層**
- 包含各種核心操作邏輯：reader、writer、deleter、path-lister、batch-processor、searcher
- 每個模組負責特定的業務邏輯，並依賴 services 層

**tools/ 層**
- 提供 6 個 MCP 工具：`i18n-get`、`i18n-set`、`i18n-delete`、`i18n-list-paths`、`i18n-batch`、`i18n-search`
- 每個工具對應一個特定的 MCP 操作

### 環境配置

**預設配置**
- i18n 檔案路徑：`./locales` (可透過 `I18N_LOCALES_PATH` 環境變數設定)
- 檔案格式：每個語系一個 JSON 檔案（如 `zh-tw.json`、`en.json`）

**測試環境**
- 使用 vitest v3.x 進行測試
- 測試檔案放置於各模組的 `__tests__/` 資料夾
- 測試夾具位於 `__tests__/fixtures/`
- 暫存測試資料使用 `__tests__/temp/`

## TDD 開發流程

本專案遵循嚴格的 TDD 開發模式：

1. **先寫測試** - 每個功能都必須先撰寫對應的測試案例
2. **確認紅燈** - 執行測試確認失敗
3. **撰寫程式** - 實作最少的程式碼讓測試通過
4. **確認綠燈** - 執行測試確認通過
5. **重構** - 改善程式碼品質但不破壞測試

### 開發順序建議

基於依賴關係，建議按以下順序開發：

1. `types/i18n-types.ts` - 先定義所有類型
2. `services/path-utils.ts` - 路徑解析基礎工具
3. `services/file-handler.ts` - 檔案操作基礎
4. `services/i18n-manager.ts` - 檔案管理統一介面
5. `core/` 各模組（依照 reader → writer → deleter → path-lister → batch-processor → searcher）
6. `tools/` 各 MCP 工具

## 重要設計原則

### 路徑格式
- 使用點號分隔：`HOME.NAV.TITLE`
- 支援陣列索引：`HOME.NAV.LIST.0.TITLE`
- 支援任意深度的巢狀存取
- 路徑解析需考慮各種邊界情況

### 多語系處理
- 每個語系對應一個獨立的 JSON 檔案
- 支援單語系和多語系操作
- 批量操作可跨語系執行

### 錯誤處理
- 使用自定義 `I18nError` 類別
- 提供明確的錯誤代碼和訊息
- 所有操作結果都包含 success 狀態和錯誤資訊

### 資料類型支援
- 字串、數字、布林值
- 物件和陣列
- null 和 undefined 的適當處理

## 核心功能模組

### i18n-search（搜尋功能）

**功能概述**
透過翻譯內容反向查詢路徑，解決「知道翻譯文字，但不知道路徑」的問題。

**核心特性**
- 單個或多個查詢字串（OR 邏輯）
- 模糊搜尋（基於 fuse.js）
- 完全匹配模式（threshold: 0）
- 高度可自訂的搜尋參數
- 結果排序與限制

**使用範例**
```typescript
// 完全匹配
await searcher.search("首頁標題", "zh-tw", { threshold: 0 });

// 模糊搜尋
await searcher.search("首頁", "zh-tw", { threshold: 0.3 });

// 多查詢字串
await searcher.search(["首頁", "導航"], "zh-tw");

// 自訂參數
await searcher.search("home", "en", {
  threshold: 0.2,
  limit: 5,
  includeScore: true,
  minMatchCharLength: 2
});
```

**實作檔案**
- `src/core/i18n-searcher.ts`: 核心搜尋邏輯
- `src/tools/i18n-search-tool.ts`: MCP 工具介面
- 測試覆蓋率：54 個測試案例

## 技術細節

### 相依套件
- `@modelcontextprotocol/sdk`: MCP 協議實作
- `lodash`: 物件深層操作工具
- `fuse.js`: 模糊搜尋引擎
- `zod`: 資料驗證（如有使用）
- `vitest`: 測試框架

### TypeScript 配置
- 目標：ES2022
- 模組：ESNext
- 嚴格模式：啟用
- 輸出目錄：`./dist`

## 實作狀態

✅ **已完成功能**
- 類型定義系統 (types/)
- 基礎服務層 (services/)
- 核心業務邏輯 (core/)
  - 讀取 (i18n-reader)
  - 寫入 (i18n-writer)
  - 刪除 (i18n-deleter)
  - 路徑列表 (i18n-path-lister)
  - 批量處理 (batch-processor)
  - **搜尋 (i18n-searcher)**
- MCP 工具層 (tools/)
  - i18n-get
  - i18n-set
  - i18n-delete
  - i18n-list-paths
  - i18n-batch
  - **i18n-search**
- 完整測試套件 (151 tests, 100% pass)
- MCP 伺服器主程式

## 測試統計

- **總測試數**: 151 個測試案例
- **通過率**: 100%
- **測試檔案**: 14 個
- **核心層測試**: 68 個
- **工具層測試**: 57 個
- **服務層測試**: 26 個

最新新增的搜尋功能包含 54 個測試案例（34 個核心 + 20 個工具層）。