/**
 * JWT 校验与签发的固定参数。
 *
 * 算法固定为 RS256：私钥只在认证服务，其余服务只持有公钥，
 * 显式锁定算法可拒绝 `none` 与算法混淆攻击。
 */
export const AUTH_JWT_ALGORITHM = 'RS256'
export const AUTH_JWT_HEADER_TYPE = 'JWT'

/** 远端 JWKS 缓存：最长 10 分钟刷新一次，密钥轮换后 30 秒内可感知。 */
export const AUTH_JWKS_CACHE_MAX_AGE_MS = 10 * 60 * 1000
export const AUTH_JWKS_COOLDOWN_MS = 30_000
