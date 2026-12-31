import { randomBytes } from 'node:crypto'
import type { Request, RequestHandler } from 'express'
import type { Logger } from 'pino'
import type { AuthSessionResponse, CsrfTokenResponse } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import { successBody } from '@/common/api-response'
import { AUTH_SESSION_COOKIE_NAME, HTTP_STATUS_CREATED, HTTP_STATUS_OK } from '@/common/constant'
import { parseOrThrow } from '@/common/validation'
import { authCredentialsSchema } from '@/modules/auth/dto/auth-dto'
import type { AuthService } from '@/modules/auth/services/auth-service'
import type { AuthControllerDependencies } from '@/modules/auth/types'

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error: unknown) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((error: unknown) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })
}

function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((error: unknown) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })
}

function newCsrfToken(): string {
  return randomBytes(32).toString('base64url')
}

function getUserId(req: Request): string {
  const { userId } = req.session
  if (!userId) {
    throw ApiError.unauthorized()
  }
  return userId
}

/** HTTP 会话生命周期与响应映射；认证规则由 AuthService 承担。 */
export class AuthController {
  private readonly service: AuthService
  private readonly secureCookies: boolean
  private readonly securityLogger: Logger

  constructor({ service, secureCookies, securityLogger }: AuthControllerDependencies) {
    this.service = service
    this.secureCookies = secureCookies
    this.securityLogger = securityLogger
  }

  readonly csrf: RequestHandler = async (req, res) => {
    if (!req.session.csrfToken) {
      req.session.csrfToken = newCsrfToken()
      await saveSession(req)
    }
    const body: CsrfTokenResponse = { csrfToken: req.session.csrfToken }
    res.status(HTTP_STATUS_OK).json(successBody(body))
  }

  readonly register: RequestHandler = async (req, res) => {
    const credentials = parseOrThrow(authCredentialsSchema, req.body, '注册信息不合法')
    const user = await this.service.register(credentials)
    await this.startAuthenticatedSession(req, user.id)
    this.securityLogger.info({ requestId: req.id }, 'auth.registration.succeeded')
    const body: AuthSessionResponse = { user, csrfToken: getUserCsrfToken(req) }
    res.status(HTTP_STATUS_CREATED).json(successBody(body))
  }

  readonly login: RequestHandler = async (req, res) => {
    const credentials = parseOrThrow(authCredentialsSchema, req.body, '登录信息不合法')
    const user = await this.service.authenticate(credentials)
    await this.startAuthenticatedSession(req, user.id)
    this.securityLogger.info({ requestId: req.id }, 'auth.login.succeeded')
    const body: AuthSessionResponse = { user, csrfToken: getUserCsrfToken(req) }
    res.status(HTTP_STATUS_OK).json(successBody(body))
  }

  readonly me: RequestHandler = async (req, res) => {
    const user = this.service.getUser(getUserId(req))
    if (!req.session.csrfToken) {
      req.session.csrfToken = newCsrfToken()
      await saveSession(req)
    }
    const body: AuthSessionResponse = { user, csrfToken: getUserCsrfToken(req) }
    res.status(HTTP_STATUS_OK).json(successBody(body))
  }

  readonly logout: RequestHandler = async (req, res) => {
    await destroySession(req)
    this.securityLogger.info({ requestId: req.id }, 'auth.logout.succeeded')
    res.clearCookie(AUTH_SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.secureCookies,
      path: '/',
    })
    res.status(HTTP_STATUS_OK).json(successBody(null))
  }

  private async startAuthenticatedSession(req: Request, userId: string): Promise<void> {
    await regenerateSession(req)
    req.session.userId = userId
    req.session.csrfToken = newCsrfToken()
    await saveSession(req)
  }
}

function getUserCsrfToken(req: Request): string {
  const { csrfToken } = req.session
  if (!csrfToken) {
    throw new Error('Authenticated session is missing its CSRF token')
  }
  return csrfToken
}
