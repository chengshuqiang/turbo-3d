import type { ErrorBody } from '../types/http.ts'

export function errorBody(requestId: string, code: string, message: string): ErrorBody {
  return { error: { code, message, ...(requestId ? { requestId } : {}) } }
}

/** Express body-parser 抛出的错误带有 status 字段。 */
export function isBodyParserError(error: unknown): error is Error & { status: number } {
  return (
    error instanceof Error &&
    'status' in error &&
    typeof (error as { status?: unknown }).status === 'number'
  )
}
