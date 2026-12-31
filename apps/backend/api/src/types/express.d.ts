export {}

declare global {
  namespace Express {
    interface Request {
      /** 由 request-context 中间件写入的请求 ID，用于串联日志与响应头。 */
      id: string
      /** 由 Access Token 中间件从 JWT 的 sub 声明写入。 */
      authenticatedUserId?: string
    }
  }
}
