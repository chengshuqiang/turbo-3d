export {}

declare global {
  namespace Express {
    interface Request {
      /** 由 request-context 中间件写入的请求 ID，用于串联日志与响应头。 */
      id: string
      /** 由认证中间件从服务端会话写入。 */
      authenticatedUserId?: string
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    userId?: string
    csrfToken?: string
  }
}
