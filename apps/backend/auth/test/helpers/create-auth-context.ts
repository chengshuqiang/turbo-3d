import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { generateKeyPairSync } from 'node:crypto'
import type { Express, RequestHandler } from 'express'
import pino from 'pino'
import {
  AUTH_AUDIENCES,
  AUTH_ISSUER,
  AUTH_REFRESH_COOKIE_NAME,
  AUTH_REFRESH_COOKIE_PATH,
  AUTH_REFRESH_TOKEN_TTL_SECONDS,
} from '@3d-studio/shared'
import {
  createAccessTokenVerifier,
  createRefreshTokenVerifier,
  createTokenSigner,
} from '@3d-studio/auth-jwt'
import { createApp } from '@/app'
import { AuthController } from '@/modules/auth/controllers/auth-controller'
import { AuthService } from '@/modules/auth/services/auth-service'
import { JwtService } from '@/modules/tokens/jwt-service'
import { RefreshSessionRepository } from '@/modules/tokens/refresh-session-repository'
import { RefreshSessionService } from '@/modules/tokens/refresh-session-service'
import { UserRepository } from '@/modules/users/repositories/user-repository'
import { createOriginGuard } from '@/middleware/origin-guard'
import { createRequireAccessToken } from '@/middleware/require-access-token'
import type { AuthConfig } from '@/types/index'

const passThrough: RequestHandler = (_req, _res, next) => {
  next()
}

export const TEST_PASSWORD = 'correct-password-123'
export const TEST_ORIGIN = 'http://localhost:5173'

const logger = pino({ level: 'silent' })

/** 测试上下文：临时数据目录 + 真实 RSA 密钥 + 完整装配的 Express 应用。 */
export interface AuthTestContext {
  app: Express
  /** 旋转宽限期：测试重放检测时传 0。 */
  setRotateGraceSeconds: (seconds: number) => Promise<void>
  cleanup: () => void
}

export function readRefreshCookie(response: { headers: Record<string, unknown> }): string {
  const raw = response.headers['set-cookie']
  const cookies = Array.isArray(raw) ? (raw as string[]) : []
  const target = cookies.find((item) => item.startsWith(`${AUTH_REFRESH_COOKIE_NAME}=`))
  if (!target) {
    throw new Error('响应中没有设置 Refresh Cookie')
  }
  return target.split(';')[0] ?? ''
}

export function hasClearedRefreshCookie(response: { headers: Record<string, unknown> }): boolean {
  const raw = response.headers['set-cookie']
  const cookies = Array.isArray(raw) ? (raw as string[]) : []
  const target = cookies.find((item) => item.startsWith(`${AUTH_REFRESH_COOKIE_NAME}=`))
  return Boolean(target && /Expires=Thu, 01 Jan 1970|Max-Age=0/i.test(target))
}

export async function createAuthContext(rotateGraceSeconds = 30): Promise<AuthTestContext> {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), '3d-studio-auth-test-'))
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  })
  const jwt = {
    issuer: AUTH_ISSUER,
    audiences: [...AUTH_AUDIENCES],
    kid: 'test-kid',
    privateKeyPem: privateKey,
    publicKeyPem: publicKey,
    accessTtlSeconds: 1800,
    refreshTtlSeconds: AUTH_REFRESH_TOKEN_TTL_SECONDS,
    rotateGraceSeconds,
  }
  const config: AuthConfig = {
    nodeEnv: 'test',
    port: 0,
    host: '127.0.0.1',
    corsOrigins: [TEST_ORIGIN],
    dataDir,
    usersFilePath: path.join(dataDir, 'users.json'),
    refreshSessionsFilePath: path.join(dataDir, 'refresh-sessions.json'),
    logDir: path.join(dataDir, 'logs'),
    logLevel: 'silent',
    logToFile: false,
    logMaxFileBytes: 1024,
    logRetentionDays: 1,
    requestBodyLimit: '64kb',
    requestTimeoutMs: 15_000,
    trustProxyHops: 0,
    jwt,
    cookie: {
      name: AUTH_REFRESH_COOKIE_NAME,
      secure: false,
      path: AUTH_REFRESH_COOKIE_PATH,
      maxAgeMs: AUTH_REFRESH_TOKEN_TTL_SECONDS * 1000,
    },
    rateLimit: { windowMs: 15 * 60 * 1000, loginMax: 10, registerMax: 5 },
  }

  const users = new UserRepository(config.usersFilePath)
  const sessions = new RefreshSessionRepository(config.refreshSessionsFilePath)
  const signer = await createTokenSigner({
    issuer: jwt.issuer,
    audiences: jwt.audiences,
    kid: jwt.kid,
    privateKeyPem: jwt.privateKeyPem,
    publicKeyPem: jwt.publicKeyPem,
    accessTtlSeconds: jwt.accessTtlSeconds,
    refreshTtlSeconds: jwt.refreshTtlSeconds,
  })
  const jwtService = new JwtService(signer)
  const verifierOptions = {
    issuer: jwt.issuer,
    audiences: jwt.audiences,
    publicKeyPem: jwt.publicKeyPem,
  }

  async function buildApp(graceSeconds: number): Promise<Express> {
    const sessionService = new RefreshSessionService({
      sessions,
      users,
      jwt: jwtService,
      verifier: createRefreshTokenVerifier(verifierOptions),
      rotateGraceSeconds: graceSeconds,
    })
    const authController = new AuthController({
      service: new AuthService(users),
      sessions: sessionService,
      jwt: jwtService,
      cookie: config.cookie,
      securityLogger: logger,
    })
    return createApp({
      config,
      logger,
      storageHealth: () => users.isHealthy() && sessions.isHealthy(),
      authController,
      loginRateLimiter: passThrough,
      registerRateLimiter: passThrough,
      requireAccessToken: createRequireAccessToken(createAccessTokenVerifier(verifierOptions)),
      originGuard: createOriginGuard(config.corsOrigins),
    })
  }

  let app = await buildApp(rotateGraceSeconds)

  return {
    get app() {
      return app
    },
    async setRotateGraceSeconds(seconds: number) {
      app = await buildApp(seconds)
    },
    cleanup() {
      fs.rmSync(dataDir, { recursive: true, force: true })
    },
  }
}
