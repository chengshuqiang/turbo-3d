import type { ErrorRequestHandler, RequestHandler } from 'express'
import type { Logger } from 'pino'
import { ZodError } from 'zod'
import type { ApiErrorBody, ApiErrorDetail } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import { toErrorDetails } from '@/common/validation'
import type { BodyParserError } from '@/middleware/types'

/** body-parser 抛出的错误带有这些类型标识。 */
const BODY_PARSER_MALFORMED_JSON = 'entity.parse.failed'
const BODY_PARSER_TOO_LARGE = 'entity.too.large'

const HTTP_STATUS_VALIDATION_ERROR = 400
const HTTP_STATUS_NOT_FOUND = 404
const HTTP_STATUS_PAYLOAD_TOO_LARGE = 413
const HTTP_STATUS_INTERNAL_ERROR = 500

function isBodyParserError(error: unknown): error is BodyParserError {
  return error instanceof Error && typeof (error as BodyParserError).type === 'string'
}

/** 组装统一失败响应：msg 放可读提示，data 承载字段明细与请求 ID，code 用 HTTP 状态码。 */
function buildErrorBody(
  status: number,
  message: string,
  requestId: string | undefined,
  details?: ApiErrorDetail[],
): ApiErrorBody {
  const data: ApiErrorBody['data'] = {}
  if (details && details.length > 0) {
    data.details = details
  }
  if (requestId) {
    data.requestId = requestId
  }
  return { data, msg: message, code: status }
}

/**
 * 统一错误处理：把各类异常转换为统一响应外壳。
 * 5xx 记录完整堆栈；4xx 只记录摘要，且始终不打印请求体与请求头，避免敏感数据落盘。
 */
export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  const errorLogger = logger.child({ logType: 'error' })

  return (error, req, res, _next) => {
    const requestId = typeof req.id === 'string' ? req.id : undefined
    const log = errorLogger.child({ requestId, method: req.method, path: req.path })
    const write = (status: number, body: ApiErrorBody): void => {
      res.status(status).json(body)
    }

    if (res.headersSent) {
      res.end()
      return
    }

    if (error instanceof ApiError) {
      log.warn({ status: error.status }, 'request.failed')
      write(error.status, buildErrorBody(error.status, error.message, requestId, error.details))
      return
    }

    if (error instanceof ZodError) {
      log.warn({ status: HTTP_STATUS_VALIDATION_ERROR }, 'request.failed')
      write(
        HTTP_STATUS_VALIDATION_ERROR,
        buildErrorBody(
          HTTP_STATUS_VALIDATION_ERROR,
          '请求参数校验失败',
          requestId,
          toErrorDetails(error),
        ),
      )
      return
    }

    if (isBodyParserError(error)) {
      if (error.type === BODY_PARSER_TOO_LARGE) {
        log.warn({ status: HTTP_STATUS_PAYLOAD_TOO_LARGE }, 'request.failed')
        write(
          HTTP_STATUS_PAYLOAD_TOO_LARGE,
          buildErrorBody(
            HTTP_STATUS_PAYLOAD_TOO_LARGE,
            '请求体过大，请精简项目内容后重试',
            requestId,
          ),
        )
        return
      }
      if (error.type === BODY_PARSER_MALFORMED_JSON) {
        log.warn({ status: HTTP_STATUS_VALIDATION_ERROR }, 'request.failed')
        write(
          HTTP_STATUS_VALIDATION_ERROR,
          buildErrorBody(HTTP_STATUS_VALIDATION_ERROR, '请求体不是合法的 JSON', requestId),
        )
        return
      }
    }

    log.error({ err: error }, 'request.failed.unhandled')
    write(
      HTTP_STATUS_INTERNAL_ERROR,
      buildErrorBody(HTTP_STATUS_INTERNAL_ERROR, '服务器内部错误，请稍后重试', requestId),
    )
  }
}

/** 未匹配任何路由时返回统一 404 结构。 */
export function createNotFoundHandler(): RequestHandler {
  return (req, res) => {
    const requestId = typeof req.id === 'string' ? req.id : undefined
    res
      .status(HTTP_STATUS_NOT_FOUND)
      .json(
        buildErrorBody(HTTP_STATUS_NOT_FOUND, `接口不存在：${req.method} ${req.path}`, requestId),
      )
  }
}
