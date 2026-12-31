import type { AuthUser } from '@3d-studio/shared'

/** 刷新会话状态。 */
export type RefreshSessionStatus = 'active' | 'rotated' | 'revoked'

/** 刷新会话记录：只保存 jti 哈希，不保存令牌原文。 */
export interface RefreshSessionRecord {
  jtiHash: string
  familyId: string
  userId: string
  status: RefreshSessionStatus
  issuedAt: string
  expiresAt: string
  rotatedAt: string | null
  rotatedTo: string | null
  userAgentHash: string | null
  createdIp: string | null
}

/** 新建刷新会话的入参。 */
export interface RefreshSessionCreateInput {
  jtiHash: string
  familyId: string
  userId: string
  issuedAt: string
  expiresAt: string
  userAgentHash: string | null
  createdIp: string | null
}

/** 请求侧指纹：只保留哈希后的 UA 与 IP，便于排查异常设备。 */
export interface RequestFingerprint {
  userAgentHash: string | null
  createdIp: string | null
}

/** 登录 / 注册 / 刷新成功后返回给客户端的数据。 */
export interface IssuedSession {
  accessToken: string
  expiresIn: number
  /** 刷新令牌始终轮换，因此该字段在成功路径上不为空。 */
  refreshToken: string | null
}

/** 刷新结果：额外带回用户信息，避免控制器二次查询。 */
export interface RotatedSession extends IssuedSession {
  user: AuthUser
}
