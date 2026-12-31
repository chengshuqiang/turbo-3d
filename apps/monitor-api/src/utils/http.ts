import type { Request } from 'express'
import type { ApiErrorBody, ApiResponse } from '@3d-studio/shared'
import { API_SUCCESS_CODE, API_SUCCESS_MESSAGE } from '@3d-studio/shared'

/** 统一失败响应：msg 放可读提示，data 携带请求 ID，code 用 HTTP 状态码。 */
export function errorBody(requestId: string, message: string, status: number): ApiErrorBody {
  return { data: requestId ? { requestId } : {}, msg: message, code: status }
}

/** 统一成功响应：业务数据 + 可读提示 + 成功状态码。 */
export function successBody<T>(data: T, msg: string = API_SUCCESS_MESSAGE): ApiResponse<T> {
  return { data, msg, code: API_SUCCESS_CODE }
}

/** 客户端地址：用于限流与日志，不落任何用户标识。 */
export function clientAddress(request: Request): string {
  return request.ip ?? request.socket.remoteAddress ?? 'unknown'
}

/** Express body-parser 抛出的错误带有 status 字段。 */
export function isBodyParserError(error: unknown): error is Error & { status: number } {
  return (
    error instanceof Error &&
    'status' in error &&
    typeof (error as { status?: unknown }).status === 'number'
  )
}
