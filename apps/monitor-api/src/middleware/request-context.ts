import { randomUUID } from 'node:crypto'
import type { Request, RequestHandler } from 'express'
import { MONITOR_REQUEST_ID_HEADER } from '../constants.js'
import type { RequestIdStore } from '../types/http.js'

class WeakMapRequestIdStore implements RequestIdStore {
  private readonly ids = new WeakMap<Request, string>()

  set(request: Request, requestId: string): void {
    this.ids.set(request, requestId)
  }

  get(request: Request): string {
    return this.ids.get(request) ?? ''
  }
}

/** 请求 ID 只保存在内存 WeakMap 中，避免污染请求对象与日志。 */
export function createRequestIdStore(): RequestIdStore {
  return new WeakMapRequestIdStore()
}

export function requestContext(requestIds: RequestIdStore): RequestHandler {
  return (request, response, next) => {
    const requestId = randomUUID()
    requestIds.set(request, requestId)
    response.locals.requestId = requestId
    response.setHeader(MONITOR_REQUEST_ID_HEADER, requestId)
    response.setHeader('Cache-Control', 'no-store')
    next()
  }
}
