import type { ZodError, ZodType } from 'zod'
import type { ApiErrorDetail } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'

/** 错误响应里最多回传的字段级明细数量，避免超长响应。 */
const MAX_ERROR_DETAILS = 10

/** 把 zod 校验失败转成统一的字段级明细。 */
export function toErrorDetails(error: ZodError): ApiErrorDetail[] {
  return error.issues.slice(0, MAX_ERROR_DETAILS).map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join('.') : '(root)',
    message: issue.message,
  }))
}

/** 校验输入；失败时抛出带明细的 ApiError（由错误中间件统一序列化）。 */
export function parseOrThrow<T>(schema: ZodType<T>, input: unknown, message: string): T {
  const result = schema.safeParse(input)
  if (!result.success) {
    throw ApiError.validation(message, toErrorDetails(result.error))
  }
  return result.data
}
