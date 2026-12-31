import { createHash, randomUUID } from 'node:crypto'
import { AUTH_TOKEN_TYPE_REFRESH } from '@3d-studio/shared'
import type { AuthUser } from '@3d-studio/shared'
import type { RefreshTokenVerifier } from '@3d-studio/auth-jwt'
import { ApiError } from '@/common/api-error'
import type { JwtService } from '@/modules/tokens/jwt-service'
import type { RefreshSessionRepository } from '@/modules/tokens/refresh-session-repository'
import type { IssuedSession, RequestFingerprint, RotatedSession } from '@/modules/tokens/types'
import type { UserRepository } from '@/modules/users/repositories/user-repository'

/** sha256 十六进制摘要；jti 与 UA 都只以摘要形式落盘。 */
function hashValue(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

/** Refresh Token 的 jti 摘要，用于在会话表中定位记录。 */
export function hashJti(jti: string): string {
  return hashValue(jti)
}

/** UA 摘要；未提供 UA 时返回 null。 */
export function hashUserAgent(userAgent: string | undefined): string | null {
  return userAgent ? hashValue(userAgent) : null
}

/** 刷新会话服务：签发、轮换、重放检测与撤销。 */
export class RefreshSessionService {
  private readonly sessions: RefreshSessionRepository
  private readonly users: UserRepository
  private readonly jwt: JwtService
  private readonly verifier: RefreshTokenVerifier
  private readonly rotateGraceSeconds: number

  constructor(deps: {
    sessions: RefreshSessionRepository
    users: UserRepository
    jwt: JwtService
    verifier: RefreshTokenVerifier
    rotateGraceSeconds: number
  }) {
    this.sessions = deps.sessions
    this.users = deps.users
    this.jwt = deps.jwt
    this.verifier = deps.verifier
    this.rotateGraceSeconds = deps.rotateGraceSeconds
  }

  /** 登录 / 注册成功：开启新的令牌族。 */
  async startSession(user: AuthUser, fingerprint: RequestFingerprint): Promise<IssuedSession> {
    const familyId = randomUUID()
    const access = await this.jwt.issueAccessToken(user)
    const refresh = await this.jwt.issueRefreshToken(user, familyId)
    this.sessions.create({
      jtiHash: hashJti(refresh.jti),
      familyId,
      userId: user.id,
      issuedAt: new Date().toISOString(),
      expiresAt: refresh.expiresAt,
      userAgentHash: fingerprint.userAgentHash,
      createdIp: fingerprint.createdIp,
    })

    return { accessToken: access.token, expiresIn: access.expiresIn, refreshToken: refresh.token }
  }

  /**
   * 刷新：校验 Refresh Cookie → 校验会话状态 → 轮换令牌。
   *
   * 已轮换的令牌在宽限期内视为并发刷新，重新签发同族令牌；
   * 超过宽限期视为令牌泄露，撤销整个令牌族。
   */
  async rotate(rawToken: string, fingerprint: RequestFingerprint): Promise<RotatedSession> {
    let claims
    try {
      claims = await this.verifier.verify(rawToken)
    } catch {
      throw ApiError.unauthorized('登录已过期，请重新登录')
    }
    if (claims.typ !== AUTH_TOKEN_TYPE_REFRESH) {
      throw ApiError.unauthorized('登录已过期，请重新登录')
    }

    const record = this.sessions.findByJtiHash(hashJti(claims.jti))
    if (!record || record.userId !== claims.sub || record.familyId !== claims.fid) {
      throw ApiError.unauthorized('登录已过期，请重新登录')
    }
    if (record.status === 'revoked') {
      throw ApiError.unauthorized('登录已失效，请重新登录')
    }
    if (record.status === 'rotated' && !this.withinGrace(record.rotatedAt)) {
      // 旧令牌被重放：撤销整族，强制两端重新登录
      this.sessions.revokeFamily(record.familyId)
      throw ApiError.unauthorized('登录状态异常，请重新登录')
    }

    const user = this.users.findById(claims.sub)
    if (!user) {
      throw ApiError.unauthorized('登录已失效，请重新登录')
    }
    const authUser: AuthUser = { id: user.id, email: user.email, createdAt: user.created_at }

    const access = await this.jwt.issueAccessToken(authUser)
    const refresh = await this.jwt.issueRefreshToken(authUser, record.familyId)
    const rotatedAt = new Date().toISOString()
    this.sessions.create({
      jtiHash: hashJti(refresh.jti),
      familyId: record.familyId,
      userId: authUser.id,
      issuedAt: rotatedAt,
      expiresAt: refresh.expiresAt,
      userAgentHash: fingerprint.userAgentHash,
      createdIp: fingerprint.createdIp,
    })
    if (record.status === 'active') {
      this.sessions.markRotated(record.jtiHash, hashJti(refresh.jti), rotatedAt)
    }

    return {
      accessToken: access.token,
      expiresIn: access.expiresIn,
      refreshToken: refresh.token,
      user: authUser,
    }
  }

  /** 登出：撤销当前令牌族；令牌无效时静默成功，避免暴露会话状态。 */
  async revoke(rawToken: string): Promise<void> {
    try {
      const claims = await this.verifier.verify(rawToken)
      this.sessions.revokeFamily(claims.fid)
    } catch {
      // 令牌已过期或伪造：无状态可撤销，直接返回成功
    }
  }

  private withinGrace(rotatedAt: string | null): boolean {
    if (!rotatedAt) {
      return false
    }
    return Date.now() - Date.parse(rotatedAt) <= this.rotateGraceSeconds * 1000
  }
}
