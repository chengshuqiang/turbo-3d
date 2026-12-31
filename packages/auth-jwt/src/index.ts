/**
 * JWT 能力封装：认证服务签发与验签，业务 API 与监控 API 只做 Access Token 验签。
 *
 * 这里只处理令牌本身；刷新令牌状态、Cookie 与限流由认证服务负责。
 */
import { randomUUID } from 'node:crypto'
import { SignJWT, createRemoteJWKSet, exportJWK, importPKCS8, importSPKI, jwtVerify } from 'jose'
import {
  AUTH_CLOCK_TOLERANCE_SECONDS,
  AUTH_TOKEN_TYPE_ACCESS,
  AUTH_TOKEN_TYPE_REFRESH,
} from '@3d-studio/shared'
import type { AuthAccessTokenClaims, AuthJwk, AuthJwksResponse } from '@3d-studio/shared'
import {
  AUTH_JWKS_CACHE_MAX_AGE_MS,
  AUTH_JWKS_COOLDOWN_MS,
  AUTH_JWT_ALGORITHM,
  AUTH_JWT_HEADER_TYPE,
} from './constants.ts'
export type * from './types.ts'
export { AUTH_JWT_ALGORITHM } from './constants.ts'

import type {
  AccessTokenVerifier,
  AccessTokenVerifierOptions,
  RefreshTokenClaims,
  RefreshTokenSubject,
  RefreshTokenVerifier,
  SignedAccessToken,
  SignedRefreshToken,
  TokenSigner,
  TokenSignerOptions,
  TokenSubject,
} from './types.ts'

/** 从 Authorization 头中取出裸 Token；格式不合法时返回 null。 */
export function extractBearerToken(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }
  const match = /^Bearer\s+(\S+)$/i.exec(value.trim())
  return match?.[1] ?? null
}

/** 生成当前时间的 Unix 秒。 */
export function currentUnixSeconds(): number {
  return Math.floor(Date.now() / 1000)
}

/** 解析远端 JWKS；返回 null 表示使用本地公钥。 */
function createKeyResolver(options: AccessTokenVerifierOptions) {
  if (!options.jwksUrl && !options.publicKeyPem) {
    throw new Error('Token verifier requires either jwksUrl or publicKeyPem')
  }
  if (options.jwksUrl) {
    return createRemoteJWKSet(new URL(options.jwksUrl), {
      cacheMaxAge: AUTH_JWKS_CACHE_MAX_AGE_MS,
      cooldownDuration: AUTH_JWKS_COOLDOWN_MS,
    })
  }
  return importSPKI(options.publicKeyPem!, AUTH_JWT_ALGORITHM)
}

/** 校验通用 JWT 声明（签名、签发者、受众与有效期）。 */
async function verifySignature(
  token: string,
  options: AccessTokenVerifierOptions,
): Promise<Record<string, unknown>> {
  const resolved = createKeyResolver(options)
  const key = typeof resolved === 'function' ? resolved : await resolved
  const { payload } = await jwtVerify(token, key, {
    algorithms: [AUTH_JWT_ALGORITHM],
    issuer: options.issuer,
    audience: [...options.audiences],
    clockTolerance: AUTH_CLOCK_TOLERANCE_SECONDS,
  })
  return payload
}

function readAudienceClaims(aud: unknown): string[] {
  if (Array.isArray(aud)) {
    return aud.map(String)
  }
  return typeof aud === 'string' ? [aud] : []
}

/** 校验载荷中的业务字段，避免把 Refresh Token 当成 Access Token 使用。 */
function toAccessTokenClaims(payload: Record<string, unknown>): AuthAccessTokenClaims {
  const { iss, sub, aud, email, typ, jti, iat, exp } = payload
  if (typ !== AUTH_TOKEN_TYPE_ACCESS) {
    throw new Error('Unexpected token type')
  }
  if (
    typeof iss !== 'string' ||
    typeof sub !== 'string' ||
    typeof email !== 'string' ||
    typeof jti !== 'string' ||
    typeof iat !== 'number' ||
    typeof exp !== 'number'
  ) {
    throw new Error('Invalid access token payload')
  }

  return {
    iss,
    aud: readAudienceClaims(aud),
    sub,
    email,
    typ: AUTH_TOKEN_TYPE_ACCESS,
    jti,
    iat,
    exp,
  }
}

/**
 * 创建 Access Token 验签器。
 *
 * 远端 JWKS 自带缓存，适合 api 与 monitor-api；
 * 本地公钥用于测试与无法访问认证服务的离线场景。
 */
export function createAccessTokenVerifier(
  options: AccessTokenVerifierOptions,
): AccessTokenVerifier {
  return {
    async verify(token: string): Promise<AuthAccessTokenClaims> {
      return toAccessTokenClaims(await verifySignature(token, options))
    },
  }
}

/** 创建 Refresh Token 验签器；只在认证服务内使用。 */
export function createRefreshTokenVerifier(
  options: AccessTokenVerifierOptions,
): RefreshTokenVerifier {
  return {
    async verify(token: string): Promise<RefreshTokenClaims> {
      const payload = await verifySignature(token, options)
      const { iss, sub, aud, email, typ, fid, jti, iat, exp } = payload
      if (typ !== AUTH_TOKEN_TYPE_REFRESH) {
        throw new Error('Unexpected token type')
      }
      if (
        typeof iss !== 'string' ||
        typeof sub !== 'string' ||
        typeof email !== 'string' ||
        typeof fid !== 'string' ||
        typeof jti !== 'string' ||
        typeof iat !== 'number' ||
        typeof exp !== 'number'
      ) {
        throw new Error('Invalid refresh token payload')
      }

      return {
        iss,
        aud: readAudienceClaims(aud),
        sub,
        email,
        typ: AUTH_TOKEN_TYPE_REFRESH,
        fid,
        jti,
        iat,
        exp,
      }
    },
  }
}

/** 创建令牌签发器；私钥只在认证服务进程内使用。 */
export async function createTokenSigner(options: TokenSignerOptions): Promise<TokenSigner> {
  const privateKey = await importPKCS8(options.privateKeyPem, AUTH_JWT_ALGORITHM)
  const publicKey = await importSPKI(options.publicKeyPem, AUTH_JWT_ALGORITHM)
  const jwk = await exportJWK(publicKey)
  if (typeof jwk.n !== 'string' || typeof jwk.e !== 'string') {
    throw new Error('RSA public key is invalid')
  }
  const publicJwk: AuthJwk = {
    kty: 'RSA',
    kid: options.kid,
    use: 'sig',
    alg: 'RS256',
    n: jwk.n,
    e: jwk.e,
  }
  const jwks: AuthJwksResponse = { keys: [publicJwk] }

  async function sign(
    subject: TokenSubject,
    tokenType: typeof AUTH_TOKEN_TYPE_ACCESS | typeof AUTH_TOKEN_TYPE_REFRESH,
    ttlSeconds: number,
    familyId?: string,
  ): Promise<{ token: string; jti: string; issuedAt: number; expiresAt: number }> {
    const issuedAt = currentUnixSeconds()
    const jti = randomUUID()
    const expiresAt = issuedAt + ttlSeconds
    const payload: Record<string, unknown> = { email: subject.email, typ: tokenType }
    if (familyId) {
      payload.fid = familyId
    }

    const token = await new SignJWT(payload)
      .setProtectedHeader({ alg: AUTH_JWT_ALGORITHM, kid: options.kid, typ: AUTH_JWT_HEADER_TYPE })
      .setIssuer(options.issuer)
      .setAudience([...options.audiences])
      .setSubject(subject.userId)
      .setJti(jti)
      .setIssuedAt(issuedAt)
      .setExpirationTime(expiresAt)
      .sign(privateKey)

    return { token, jti, issuedAt, expiresAt }
  }

  return {
    async signAccessToken(subject: TokenSubject): Promise<SignedAccessToken> {
      const { token } = await sign(subject, AUTH_TOKEN_TYPE_ACCESS, options.accessTtlSeconds)
      return { token, expiresIn: options.accessTtlSeconds }
    },
    async signRefreshToken(subject: RefreshTokenSubject): Promise<SignedRefreshToken> {
      const { token, jti, expiresAt } = await sign(
        subject,
        AUTH_TOKEN_TYPE_REFRESH,
        options.refreshTtlSeconds,
        subject.familyId,
      )
      return { token, jti, expiresAt: new Date(expiresAt * 1000).toISOString() }
    },
    getJwks: () => jwks,
  }
}
