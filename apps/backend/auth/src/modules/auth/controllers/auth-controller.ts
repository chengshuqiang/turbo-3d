import type { Request, RequestHandler, Response } from 'express'
import type { Logger } from 'pino'
import type { AuthTokenResponse, AuthUser } from '@3d-studio/shared'
import { AUTH_ACCESS_TOKEN_PREFIX } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import { successBody } from '@/common/api-response'
import { HTTP_STATUS_CREATED, HTTP_STATUS_OK } from '@/common/constant'
import { parseOrThrow } from '@/common/validation'
import { authCredentialsSchema } from '@/modules/auth/dto/auth-dto'
import { clearRefreshCookie, readCookie, setRefreshCookie } from '@/modules/auth/utils'
import type { AuthControllerDependencies } from '@/modules/auth/types'
import type { AuthService } from '@/modules/auth/services/auth-service'
import type { JwtService } from '@/modules/tokens/jwt-service'
import { hashUserAgent } from '@/modules/tokens/refresh-session-service'
import type { RefreshSessionService } from '@/modules/tokens/refresh-session-service'
import type { IssuedSession, RequestFingerprint } from '@/modules/tokens/types'
import type { CookieConfig } from '@/types/index'

/** 认证接口的 HTTP 层：Cookie 读写与响应映射；认证规则由 Service 承担。 */
export class AuthController {
  private readonly service: AuthService
  private readonly sessions: RefreshSessionService
  private readonly jwt: JwtService
  private readonly cookie: CookieConfig
  private readonly securityLogger: Logger

  constructor({ service, sessions, jwt, cookie, securityLogger }: AuthControllerDependencies) {
    this.service = service
    this.sessions = sessions
    this.jwt = jwt
    this.cookie = cookie
    this.securityLogger = securityLogger
  }

  readonly register: RequestHandler = async (req, res) => {
    const credentials = parseOrThrow(authCredentialsSchema, req.body, '注册信息不合法')
    const user = await this.service.register(credentials)
    const session = await this.sessions.startSession(user, fingerprint(req))
    this.securityLogger.info({ requestId: req.id }, 'auth.registration.succeeded')
    this.sendSession(res, user, session, HTTP_STATUS_CREATED)
  }

  readonly login: RequestHandler = async (req, res) => {
    const credentials = parseOrThrow(authCredentialsSchema, req.body, '登录信息不合法')
    const user = await this.service.authenticate(credentials)
    const session = await this.sessions.startSession(user, fingerprint(req))
    this.securityLogger.info({ requestId: req.id }, 'auth.login.succeeded')
    this.sendSession(res, user, session, HTTP_STATUS_OK)
  }

  readonly refresh: RequestHandler = async (req, res) => {
    const rawToken = readCookie(req.get('cookie'), this.cookie.name)
    if (!rawToken) {
      throw ApiError.unauthorized('登录已过期，请重新登录')
    }
    const session = await this.sessions.rotate(rawToken, fingerprint(req))
    this.sendSession(res, session.user, session, HTTP_STATUS_OK)
  }

  readonly logout: RequestHandler = async (req, res) => {
    const rawToken = readCookie(req.get('cookie'), this.cookie.name)
    if (rawToken) {
      await this.sessions.revoke(rawToken)
    }
    clearRefreshCookie(res, this.cookie)
    this.securityLogger.info({ requestId: req.id }, 'auth.logout.succeeded')
    res.status(HTTP_STATUS_OK).json(successBody(null))
  }

  readonly me: RequestHandler = (req, res) => {
    const userId = req.authenticatedUserId
    if (!userId) {
      throw ApiError.unauthorized()
    }
    res.status(HTTP_STATUS_OK).json(successBody(this.service.getUser(userId)))
  }

  readonly jwks: RequestHandler = (_req, res) => {
    res.set('Cache-Control', 'public, max-age=600')
    res.status(HTTP_STATUS_OK).json(this.jwt.getJwks())
  }

  private sendSession(res: Response, user: AuthUser, session: IssuedSession, status: number): void {
    if (session.refreshToken) {
      setRefreshCookie(res, this.cookie, session.refreshToken)
    }
    const body: AuthTokenResponse = {
      user,
      accessToken: `${AUTH_ACCESS_TOKEN_PREFIX}${session.accessToken}`,
      expiresIn: session.expiresIn,
    }
    res.status(status).json(successBody(body))
  }
}

/** 提取请求指纹：UA 只保存哈希，IP 仅记录来源。 */
function fingerprint(req: Request): RequestFingerprint {
  return {
    userAgentHash: hashUserAgent(req.get('user-agent')),
    createdIp: req.ip ?? null,
  }
}
