import type { ApiResponse } from '@3d-studio/shared'
import { API_SUCCESS_CODE, API_SUCCESS_MESSAGE } from '@3d-studio/shared'

/** 组装统一成功响应：业务数据 + 可读提示 + 成功状态码。 */
export function successBody<T>(data: T, msg: string = API_SUCCESS_MESSAGE): ApiResponse<T> {
  return { data, msg, code: API_SUCCESS_CODE }
}
