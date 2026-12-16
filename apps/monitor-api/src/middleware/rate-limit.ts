import type { RequestHandler } from 'express'
import { MAX_TRACKED_CLIENTS } from '../constants.js'
import type { RateWindow, RequestIdStore } from '../types/http.js'
import { errorBody } from '../utils/http.js'

export interface RateLimitOptions {
  windowMs: number
  maxRequests: number
  requestIds: RequestIdStore
}

/** 固定窗口限流，按客户端地址计数并限制内存中的客户端数量。 */
export function rateLimit(options: RateLimitOptions): RequestHandler {
  const windows = new Map<string, RateWindow>()
  return (request, response, next) => {
    const now = Date.now()
    const client = request.ip ?? request.socket.remoteAddress ?? 'unknown'
    const current = windows.get(client)

    if (!current || now - current.startedAt >= options.windowMs) {
      if (windows.size >= MAX_TRACKED_CLIENTS) {
        for (const [key, window] of windows) {
          if (now - window.startedAt >= options.windowMs) windows.delete(key)
        }
      }
      if (windows.size >= MAX_TRACKED_CLIENTS) {
        response
          .status(429)
          .json(errorBody(options.requestIds.get(request), 'RATE_LIMITED', 'Too many requests'))
        return
      }
      windows.set(client, { startedAt: now, requests: 1 })
      next()
      return
    }

    current.requests += 1
    if (current.requests > options.maxRequests) {
      response
        .status(429)
        .json(errorBody(options.requestIds.get(request), 'RATE_LIMITED', 'Too many requests'))
      return
    }
    next()
  }
}
