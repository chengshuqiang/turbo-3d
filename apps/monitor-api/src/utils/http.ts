import type { Request } from 'express'
import type { ErrorBody } from '@/types/http'

export function errorBody(requestId: string, code: string, message: string): ErrorBody {
  return { error: { code, message, ...(requestId ? { requestId } : {}) } }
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
