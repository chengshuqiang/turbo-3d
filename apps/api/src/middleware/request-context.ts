import { randomUUID } from 'node:crypto'
import type { RequestHandler } from 'express'
import { REQUEST_ID_HEADER, REQUEST_ID_PATTERN } from '../common/constant.js'

/**
 * 为每个请求分配 ID：优先复用客户端传入的合法 ID，否则生成 UUID。
 * ID 同时写入响应头，便于用户报错时对齐日志。
 */
export function createRequestContext(): RequestHandler {
  return (req, res, next) => {
    const incoming = req.headers[REQUEST_ID_HEADER]
    req.id =
      typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID()
    res.setHeader(REQUEST_ID_HEADER, req.id)
    next()
  }
}
