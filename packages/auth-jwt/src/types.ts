import type { AuthAccessTokenClaims, AuthJwksResponse } from '@3d-studio/shared'

/** 验签参数：优先使用远端 JWKS，本地公钥用于测试与离线部署。 */
export interface AccessTokenVerifierOptions {
  issuer: string
  audiences: readonly string[]
  jwksUrl?: string
  publicKeyPem?: string
}

/** Access Token 验签器：解析失败统一抛错，由调用方映射成 401。 */
export interface AccessTokenVerifier {
  verify: (token: string) => Promise<AuthAccessTokenClaims>
}

/** Refresh JWT 载荷，只在认证服务内部使用。 */
export interface RefreshTokenClaims {
  iss: string
  aud: string[]
  sub: string
  email: string
  typ: 'refresh'
  fid: string
  jti: string
  iat: number
  exp: number
}

/** Refresh Token 验签器。 */
export interface RefreshTokenVerifier {
  verify: (token: string) => Promise<RefreshTokenClaims>
}

/** 签发参数：私钥与公钥都只在认证服务侧使用。 */
export interface TokenSignerOptions {
  issuer: string
  audiences: readonly string[]
  kid: string
  privateKeyPem: string
  publicKeyPem: string
  accessTtlSeconds: number
  refreshTtlSeconds: number
}

/** 需要写入令牌的身份信息。 */
export interface TokenSubject {
  userId: string
  email: string
}

/** Refresh Token 额外携带令牌族 ID，用于轮换与重放检测。 */
export interface RefreshTokenSubject extends TokenSubject {
  familyId: string
}

/** Access Token 签发结果。 */
export interface SignedAccessToken {
  token: string
  expiresIn: number
}

/** Refresh Token 签发结果：jti 与过期时间直接落盘，避免二次解码。 */
export interface SignedRefreshToken {
  token: string
  jti: string
  expiresAt: string
}

/** 令牌签发器。 */
export interface TokenSigner {
  signAccessToken: (subject: TokenSubject) => Promise<SignedAccessToken>
  signRefreshToken: (subject: RefreshTokenSubject) => Promise<SignedRefreshToken>
  getJwks: () => AuthJwksResponse
}
