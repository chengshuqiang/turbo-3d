import type { AuthJwksResponse, AuthUser } from '@3d-studio/shared'
import type { SignedRefreshToken, TokenSigner } from '@3d-studio/auth-jwt'

/** Access Token 签发结果。 */
export interface IssuedAccessToken {
  token: string
  expiresIn: number
}

/** 令牌签发门面：隔离上层业务与 jose 细节。 */
export class JwtService {
  private readonly signer: TokenSigner

  constructor(signer: TokenSigner) {
    this.signer = signer
  }

  issueAccessToken(user: AuthUser): Promise<IssuedAccessToken> {
    return this.signer.signAccessToken({ userId: user.id, email: user.email })
  }

  issueRefreshToken(user: AuthUser, familyId: string): Promise<SignedRefreshToken> {
    return this.signer.signRefreshToken({ userId: user.id, email: user.email, familyId })
  }

  getJwks(): AuthJwksResponse {
    return this.signer.getJwks()
  }
}
