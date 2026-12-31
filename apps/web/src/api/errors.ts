import type { AxiosError } from 'axios'
import type { ApiErrorBody, ApiErrorDetail } from '@3d-studio/shared'
import { MESSAGE_DEFAULT_ERROR } from '@/constant'
import { NETWORK_ERROR_CODE, TIMEOUT_AXIOS_CODE, TIMEOUT_ERROR_CODE } from '@/api/constant'

/**
 * 归一化后的请求错误：无论网络异常、超时还是后端错误结构，都可用统一字段判断。
 *
 * code 为业务状态码（与 HTTP 状态码一致）；无响应时用本地字符串常量区分超时与网络不可达。
 */
export class ApiRequestError extends Error {
  readonly code: number | typeof NETWORK_ERROR_CODE | typeof TIMEOUT_ERROR_CODE
  readonly status: number | null
  readonly details: ApiErrorDetail[]
  readonly requestId: string | null

  constructor(params: {
    message: string
    code: number | typeof NETWORK_ERROR_CODE | typeof TIMEOUT_ERROR_CODE
    status?: number | null
    details?: ApiErrorDetail[]
    requestId?: string | null
  }) {
    super(params.message)
    this.name = 'ApiRequestError'
    this.code = params.code
    this.status = params.status ?? null
    this.details = params.details ?? []
    this.requestId = params.requestId ?? null
  }

  static fromAxios(error: AxiosError<ApiErrorBody>): ApiRequestError {
    const response = error.response
    if (response) {
      const body = response.data
      return new ApiRequestError({
        message: body?.msg ?? MESSAGE_DEFAULT_ERROR,
        code: typeof body?.code === 'number' ? body.code : response.status,
        status: response.status,
        details: body?.data?.details ?? [],
        requestId: body?.data?.requestId ?? null,
      })
    }

    if (error.code === TIMEOUT_AXIOS_CODE) {
      return new ApiRequestError({
        message: '请求超时，请检查后端服务是否已启动',
        code: TIMEOUT_ERROR_CODE,
      })
    }

    return new ApiRequestError({
      message: '无法连接后端服务，请确认 API 已启动并检查接口地址',
      code: NETWORK_ERROR_CODE,
    })
  }
}

/** 把任意异常转换成可直接展示的文案。 */
export function describeError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    const firstDetail = error.details[0]
    if (firstDetail) {
      return `${error.message}（${firstDetail.path}：${firstDetail.message}）`
    }
    return error.message
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return MESSAGE_DEFAULT_ERROR
}
