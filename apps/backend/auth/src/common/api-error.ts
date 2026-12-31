import type { ApiErrorDetail } from '@3d-studio/shared'

/** 业务错误：携带 HTTP 状态码与可读提示，由错误中间件序列化。 */
export class ApiError extends Error {
  readonly status: number
  readonly details: ApiErrorDetail[] | undefined

  constructor(status: number, message: string, details?: ApiErrorDetail[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }

  static unauthorized(message = '请先登录后再访问'): ApiError {
    return new ApiError(401, message)
  }

  static forbidden(message = '请求来源不被允许'): ApiError {
    return new ApiError(403, message)
  }

  static notFound(message = '资源不存在'): ApiError {
    return new ApiError(404, message)
  }

  static conflict(message = '该邮箱已注册'): ApiError {
    return new ApiError(409, message)
  }

  static rateLimited(): ApiError {
    return new ApiError(429, '尝试次数过多，请稍后重试')
  }

  static validation(message: string, details: ApiErrorDetail[] = []): ApiError {
    return new ApiError(400, message, details)
  }
}
