import type { ErrorRequestHandler } from 'express'
import { API_PREFIX } from '../constants.ts'
import { MonitorApiError } from '../api-error.ts'
import type { ErrorHandlerOptions } from '../types/http.ts'
import { errorBody, isBodyParserError } from '../utils/http.ts'

/** 统一错误出口：对外只暴露稳定的错误码与安全文案。 */
export function errorHandler(options: ErrorHandlerOptions): ErrorRequestHandler {
  return (error, request, response, _next) => {
    if (response.headersSent) {
      response.end()
      return
    }
    const bodyParserError = isBodyParserError(error)
    const statusCode =
      error instanceof MonitorApiError ? error.status : bodyParserError ? error.status : 500
    const code =
      error instanceof MonitorApiError
        ? error.code
        : bodyParserError && error.status === 413
          ? 'PAYLOAD_TOO_LARGE'
          : bodyParserError && error.status === 400
            ? 'INVALID_JSON'
            : 'INTERNAL_ERROR'
    const message =
      error instanceof MonitorApiError && statusCode < 500
        ? error.message
        : statusCode === 507
          ? 'Daily event storage limit reached'
          : statusCode >= 500
            ? 'Internal server error'
            : 'Invalid request'
    response.status(statusCode).json(errorBody(options.requestIds.get(request), code, message))
    options.record('error', statusCode >= 500 ? 'error' : 'warn', {
      requestId: options.requestIds.get(request),
      method: request.method,
      route: `${API_PREFIX}/unmatched`,
      statusCode,
    })
  }
}
