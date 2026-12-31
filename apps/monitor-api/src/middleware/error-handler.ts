import type { ErrorRequestHandler } from 'express'
import { API_PREFIX } from '@/constants'
import { MonitorApiError } from '@/api-error'
import type { ErrorHandlerOptions } from '@/types/http'
import { errorBody, isBodyParserError } from '@/utils/http'

/** 统一错误出口：对外只暴露安全文案，code 使用 HTTP 状态码。 */
export function errorHandler(options: ErrorHandlerOptions): ErrorRequestHandler {
  return (error, request, response, _next) => {
    if (response.headersSent) {
      response.end()
      return
    }
    const bodyParserError = isBodyParserError(error)
    const statusCode =
      error instanceof MonitorApiError ? error.status : bodyParserError ? error.status : 500
    const message =
      error instanceof MonitorApiError && statusCode < 500
        ? error.message
        : statusCode === 507
          ? 'Daily event storage limit reached'
          : statusCode >= 500
            ? 'Internal server error'
            : 'Invalid request'
    response
      .status(statusCode)
      .json(errorBody(options.requestIds.get(request), message, statusCode))
    options.record('error', statusCode >= 500 ? 'error' : 'warn', {
      requestId: options.requestIds.get(request),
      method: request.method,
      route: `${API_PREFIX}/unmatched`,
      statusCode,
    })
  }
}
