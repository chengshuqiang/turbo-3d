import { describe, expect, it } from 'vitest'
import type { AxiosError } from 'axios'
import type { ApiErrorBody } from '@3d-studio/shared'
import { ApiRequestError, describeError } from '../../../src/api/errors'

function buildAxiosError(partial: Partial<AxiosError<ApiErrorBody>>): AxiosError<ApiErrorBody> {
  return partial as AxiosError<ApiErrorBody>
}

describe('ApiRequestError', () => {
  it('解析后端统一错误结构', () => {
    const error = ApiRequestError.fromAxios(
      buildAxiosError({
        response: {
          status: 400,
          data: {
            error: {
              code: 'VALIDATION_ERROR',
              message: '请求参数校验失败',
              details: [{ path: 'name', message: '项目名称不能为空' }],
              requestId: 'req-1',
            },
          },
        } as AxiosError<ApiErrorBody>['response'],
      }),
    )

    expect(error.status).toBe(400)
    expect(error.code).toBe('VALIDATION_ERROR')
    expect(error.requestId).toBe('req-1')
    expect(describeError(error)).toContain('name')
  })

  it('超时归类为 TIMEOUT', () => {
    const error = ApiRequestError.fromAxios(buildAxiosError({ code: 'ECONNABORTED' }))
    expect(error.code).toBe('TIMEOUT')
    expect(error.status).toBeNull()
  })

  it('无响应时归类为网络错误', () => {
    const error = ApiRequestError.fromAxios(buildAxiosError({ code: 'ERR_NETWORK' }))
    expect(error.code).toBe('NETWORK_ERROR')
    expect(describeError(error)).toContain('无法连接后端服务')
  })

  it('非 API 异常也可转为提示文案', () => {
    expect(describeError(new Error('boom'))).toBe('boom')
    expect(describeError('unknown')).toContain('操作失败')
  })
})
