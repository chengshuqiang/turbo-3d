import type { ApiErrorCode, ApiErrorDetail } from '@3d-studio/shared'

/** 业务错误：携带 HTTP 状态码与统一错误码，由错误中间件序列化。 */
export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details: ApiErrorDetail[] | undefined

  constructor(status: number, code: ApiErrorCode, message: string, details?: ApiErrorDetail[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  static notFound(message = '资源不存在'): ApiError {
    return new ApiError(404, 'NOT_FOUND', message)
  }

  static unauthorized(message = '请先登录后再访问'): ApiError {
    return new ApiError(401, 'UNAUTHORIZED', message)
  }

  static conflict(message = '该邮箱已注册'): ApiError {
    return new ApiError(409, 'CONFLICT', message)
  }

  static csrfInvalid(): ApiError {
    return new ApiError(403, 'CSRF_INVALID', '安全校验失败，请刷新页面后重试')
  }

  static rateLimited(): ApiError {
    return new ApiError(429, 'RATE_LIMITED', '尝试次数过多，请稍后重试')
  }

  static validation(message: string, details: ApiErrorDetail[] = []): ApiError {
    return new ApiError(400, 'VALIDATION_ERROR', message, details)
  }
}
