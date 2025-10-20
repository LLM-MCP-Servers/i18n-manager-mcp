#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { I18nManager } from './services/i18n-manager.js';
import { I18nMCPTool } from './types/i18n-types.js';
import {
  i18nGetTool,
  i18nSetTool,
  i18nDeleteTool,
  i18nListPathsTool,
  i18nBatchTool,
  i18nSearchTool,
} from './tools/index.js';

/**
 * i18n Manager MCP Server
 *
 * 提供國際化翻譯檔案的管理功能，支援：
 * - 路徑式存取 (HOME.NAV.LIST.0.TITLE)
 * - 多語系支援
 * - 批量操作
 * - 完整的 CRUD 操作
 */

// 取得 locales 路徑，預設為 ./locales
const localesPath = process.env.I18N_LOCALES_PATH || `${process.cwd()}/locales`;
const manager = new I18nManager(localesPath);

// 定義所有可用工具
const tools = [
  i18nGetTool,
  i18nSetTool,
  i18nDeleteTool,
  i18nListPathsTool,
  i18nBatchTool,
  i18nSearchTool,
] satisfies I18nMCPTool<any>[];

// 建立 MCP 服務器
const server = new Server(
  {
    name: 'i18n-manager-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

// 註冊工具列表處理器
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  };
});

// 註冊工具調用處理器
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  // 查找對應的工具
  const tool = tools.find((t) => t.name === name);
  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  try {
    // 調用工具處理器，傳入 manager 實例
    const result = await tool.handler(args as any, manager);

    return {
      content: result.isError ? [{ type: 'text', text: result.content }] : result.content,
      isError: result.isError,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [{ type: 'text', text: `Error: ${errorMessage}` }],
      isError: true,
    };
  }
});

// 啟動服務器
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // 輸出服務器資訊到 stderr（不會干擾 stdio 通訊）
  console.error('🌍 i18n Manager MCP Server started');
  console.error(`📁 Locales path: ${localesPath}`);
  console.error(`🔧 Available tools: ${tools.map((t) => t.name).join(', ')}`);
}

// 錯誤處理
process.on('SIGINT', async () => {
  console.error('🛑 Shutting down i18n Manager MCP Server...');
  await server.close();
  process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

// 啟動主程序
main().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});
