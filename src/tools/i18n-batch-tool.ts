import type {
  BatchOperation,
  BatchToolArgs,
  I18nMCPTool,
  I18nToolResponse,
} from '../types/i18n-types';
import { normalizeLocales } from '../utils/locale-normalizer.js';

export const i18nBatchTool: I18nMCPTool<BatchToolArgs> = {
  name: 'i18n-batch',
  description: 'Perform multiple translation operations in a single batch',
  inputSchema: {
    type: 'object',
    properties: {
      operations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['get', 'set', 'delete'],
              description: 'The type of operation to perform',
            },
            path: {
              type: 'string',
              description: 'The dot-notation path to the translation key',
            },
            value: {
              description: 'The value to set (required for set operations)',
            },
            locale: {
              oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
              description:
                'Optional locale(s) for this operation. Overrides global locale if specified.',
            },
          },
          required: ['type', 'path'],
        },
        description: 'Array of operations to perform',
      },
      locale: {
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        description:
          'Optional global locale(s) for all operations. Can be overridden by individual operations.',
      },
    },
    required: ['operations'],
  },
  handler: async (args, manager) => {
    try {
      const { operations, locale: rawGlobalLocale } = args;
      const globalLocale = rawGlobalLocale ? normalizeLocales(rawGlobalLocale) : undefined;

      // 驗證參數
      if (!operations) {
        return {
          isError: true,
          content: 'operations is required',
        };
      }

      if (!Array.isArray(operations)) {
        return {
          isError: true,
          content: 'operations must be an array',
        };
      }

      if (operations.length === 0) {
        return {
          isError: false,
          content: [
            {
              text: JSON.stringify({ success: true, results: [] }),
            },
          ],
        };
      }

      // 動態載入其他 tools
      const { i18nGetTool } = await import('./i18n-get-tool.js');
      const { i18nSetTool } = await import('./i18n-set-tool.js');
      const { i18nDeleteTool } = await import('./i18n-delete-tool.js');

      const results: Array<{
        operation: BatchOperation;
        result: {
          success: boolean;
          data?: any;
          error?: string;
        };
      }> = [];
      let allSuccessful = true;

      for (const operation of operations) {
        // 決定使用的 locale：操作級別 > 全域級別
        let operationLocale = operation.locale || globalLocale;
        if (operationLocale && !Array.isArray(operationLocale) && typeof operationLocale === 'string') {
          operationLocale = normalizeLocales(operationLocale);
        }

        if (!operationLocale) {
          results.push({
            operation,
            result: {
              success: false,
              error: 'No locale specified for operation and no global locale provided',
            },
          });
          allSuccessful = false;
          continue;
        }

        let toolResult: I18nToolResponse;

        try {
          switch (operation.type) {
            case 'get':
              toolResult = await i18nGetTool.handler(
                {
                  path: operation.path,
                  locale: operationLocale,
                },
                manager,
              );
              break;
            case 'set':
              if (operation.value === undefined) {
                toolResult = {
                  isError: true,
                  content: 'value is required for set operations',
                };
              } else {
                toolResult = await i18nSetTool.handler(
                  {
                    path: operation.path,
                    value: operation.value,
                    locale: operationLocale,
                  },
                  manager,
                );
              }
              break;
            case 'delete':
              toolResult = await i18nDeleteTool.handler(
                {
                  path: operation.path,
                  locale: operationLocale,
                },
                manager,
              );
              break;
            default:
              toolResult = {
                isError: true,
                content: `Invalid operation type: ${operation.type}`,
              };
          }

          // 轉換 tool 結果為統一的格式
          if (toolResult.isError) {
            allSuccessful = false;
            results.push({
              operation,
              result: {
                success: false,
                error: toolResult.content,
              },
            });
          } else {
            // 解析 tool 的回傳結果
            let isOperationSuccessful = true;
            let resultData;
            let errorMessage;

            if (toolResult.content && toolResult.content.length > 0) {
              try {
                const parsedData = JSON.parse(toolResult.content[0].text);
                
                // 檢查解析後的數據是否表示失敗
                if (parsedData.success === false) {
                  isOperationSuccessful = false;
                  allSuccessful = false;
                  errorMessage = parsedData.error || 'Operation failed';
                } else {
                  // 提取實際的數據值
                  resultData = parsedData.data !== undefined ? parsedData.data : parsedData;
                }
              } catch {
                // 如果無法解析 JSON，將原始文本作為數據
                resultData = toolResult.content[0].text;
              }
            }

            results.push({
              operation,
              result: isOperationSuccessful
                ? {
                    success: true,
                    data: resultData,
                  }
                : {
                    success: false,
                    error: errorMessage,
                  },
            });
          }
        } catch (error) {
          allSuccessful = false;
          results.push({
            operation,
            result: {
              success: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            },
          });
        }
      }

      const finalResult = {
        success: allSuccessful,
        results,
      };

      return {
        isError: false,
        content: [
          {
            type: 'text',
            text: JSON.stringify(finalResult, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  },
};
