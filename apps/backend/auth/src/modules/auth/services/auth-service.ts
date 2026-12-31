import bcrypt from 'bcryptjs'
import type { AuthCredentials, AuthUser } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import { BCRYPT_SALT_ROUNDS } from '@/common/constant'
import type { UserEntity } from '@/modules/users/models/user-entity'
import type { UserRepository } from '@/modules/users/repositories/user-repository'

const DUMMY_PASSWORD_HASH = '$2b$12$l9OK8veLcG0xIoILtAW07uj6HUcgfE3gPI1JBBVZbgjI5Dlck6EVG'

function toAuthUser(user: UserEntity): AuthUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.created_at,
  }
}

/** 认证业务逻辑不依赖 Express；密码哈希只在 Repository 内部模型中流转。 */
export class AuthService {
  private readonly users: UserRepository

  constructor(users: UserRepository) {
    this.users = users
  }

  async register(credentials: AuthCredentials): Promise<AuthUser> {
    const passwordHash = await bcrypt.hash(credentials.password, BCRYPT_SALT_ROUNDS)
    return toAuthUser(this.users.create(credentials.email, passwordHash))
  }

  async authenticate(credentials: AuthCredentials): Promise<AuthUser> {
    const user = this.users.findByEmail(credentials.email)
    // 用户不存在时仍比对一次假哈希，避免通过响应时间枚举邮箱
    const passwordMatches = await bcrypt.compare(
      credentials.password,
      user?.password_hash ?? DUMMY_PASSWORD_HASH,
    )
    if (!user || !passwordMatches) {
      throw ApiError.unauthorized('邮箱或密码错误')
    }
    return toAuthUser(user)
  }

  getUser(userId: string): AuthUser {
    const user = this.users.findById(userId)
    if (!user) {
      throw ApiError.unauthorized('登录状态已失效，请重新登录')
    }
    return toAuthUser(user)
  }
}
