import { generateKeyPairSync } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import type { LevelWithSilent } from 'pino'
import {
  AUTH_ACCESS_TOKEN_TTL_SECONDS,
  AUTH_AUDIENCES,
  AUTH_ISSUER,
  AUTH_REFRESH_COOKIE_NAME,
  AUTH_REFRESH_COOKIE_PATH,
  AUTH_REFRESH_ROTATE_GRACE_SECONDS,
  AUTH_REFRESH_TOKEN_TTL_SECONDS,
} from '@3d-studio/shared'
import { ensureDirectory, writeTextFile } from '@3d-studio/utils/node'
import {
  AUTH_LOGIN_RATE_LIMIT_MAX,
  AUTH_RATE_LIMIT_WINDOW_MS,
  AUTH_REGISTER_RATE_LIMIT_MAX,
  DEFAULT_BODY_LIMIT,
  DEFAULT_CORS_ORIGINS,
  DEFAULT_DATA_DIR,
  DEFAULT_HOST,
  DEFAULT_JWT_KID,
  DEFAULT_KEYS_DIR,
  DEFAULT_LOG_DIR,
  DEFAULT_LOG_LEVEL,
  DEFAULT_NODE_ENV,
  DEFAULT_PORT,
  DEFAULT_REQUEST_TIMEOUT_MS,
  DEFAULT_TRUST_PROXY_HOPS,
  JWT_KEY_MODULUS_LENGTH,
  LOG_MAX_FILE_BYTES,
  LOG_RETENTION_DAYS,
  REFRESH_SESSIONS_FILE_NAME,
  USERS_FILE_NAME,
} from '@/common/constant'
import type { AuthConfig, NodeEnv } from '@/types/index'

/** 环境变量文件名，按优先级从高到低加载；后加载的不会覆盖已存在的变量。 */
const ENV_FILE_CANDIDATES = ['.env.local', '.env'] as const
const VALID_NODE_ENVS: readonly NodeEnv[] = ['development', 'production', 'test']
const VALID_LOG_LEVELS: readonly LevelWithSilent[] = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'silent',
]
const TRUTHY_VALUES = new Set(['1', 'true', 'yes', 'on'])
const PRIVATE_KEY_FILE_NAME = 'jwt-private.pem'
const PUBLIC_KEY_FILE_NAME = 'jwt-public.pem'

/** 从 cwd 读取 .env 文件；缺失或格式错误不阻断启动。 */
export function loadEnvFiles(cwd: string = process.cwd()): void {
  for (const fileName of ENV_FILE_CANDIDATES) {
    const filePath = path.join(cwd, fileName)
    if (!fs.existsSync(filePath)) {
      continue
    }
    try {
      process.loadEnvFile(filePath)
    } catch (error) {
      console.warn(`[config] 读取 ${fileName} 失败，已忽略：${(error as Error).message}`)
    }
  }
}

function readString(env: NodeJS.ProcessEnv, key: string, fallback: string): string {
  const raw = env[key]
  if (typeof raw !== 'string' || raw.trim() === '') {
    return fallback
  }
  return raw.trim()
}

function readNumber(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = readString(env, key, '')
  if (raw === '') {
    return fallback
  }
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function readPositiveInteger(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = env[key]
  if (typeof raw !== 'string' || raw.trim() === '') {
    return fallback
  }
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${key} must be a positive integer`)
  }
  return parsed
}

function readNonNegativeInteger(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = env[key]
  if (typeof raw !== 'string' || raw.trim() === '') {
    return fallback
  }
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${key} must be a non-negative integer`)
  }
  return parsed
}

function readBoolean(env: NodeJS.ProcessEnv, key: string, fallback: boolean): boolean {
  const raw = readString(env, key, '')
  if (raw === '') {
    return fallback
  }
  return TRUTHY_VALUES.has(raw.toLowerCase())
}

function readNodeEnv(env: NodeJS.ProcessEnv): NodeEnv {
  const raw = readString(env, 'NODE_ENV', DEFAULT_NODE_ENV)
  return (VALID_NODE_ENVS as readonly string[]).includes(raw) ? (raw as NodeEnv) : 'development'
}

function readLogLevel(env: NodeJS.ProcessEnv): LevelWithSilent {
  const raw = readString(env, 'LOG_LEVEL', DEFAULT_LOG_LEVEL)
  return (VALID_LOG_LEVELS as readonly string[]).includes(raw) ? (raw as LevelWithSilent) : 'info'
}

function readOrigins(env: NodeJS.ProcessEnv): string[] {
  const raw = readString(env, 'CORS_ORIGINS', DEFAULT_CORS_ORIGINS.join(','))
  const origins = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
  return origins.length > 0 ? origins : [...DEFAULT_CORS_ORIGINS]
}

function readAudiences(env: NodeJS.ProcessEnv): string[] {
  const raw = readString(env, 'JWT_AUDIENCE', AUTH_AUDIENCES.join(','))
  const audiences = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
  return audiences.length > 0 ? audiences : [...AUTH_AUDIENCES]
}

function resolvePath(value: string): string {
  return path.isAbsolute(value) ? value : path.resolve(process.cwd(), value)
}

/** 环境变量里的 PEM 常以 \n 转义形式传入，这里还原成真实换行。 */
function normalizePem(value: string): string {
  return value.replaceAll('\\n', '\n')
}

/**
 * 读取 RSA 密钥对。
 *
 * 优先使用环境变量注入的 PEM；否则读取密钥目录，
 * 目录为空时在本地生成一次（文件权限 0600，目录已加入 .gitignore）。
 */
function loadKeyPair(env: NodeJS.ProcessEnv, keysDir: string) {
  const inlinePrivate = readString(env, 'JWT_PRIVATE_KEY', '')
  const inlinePublic = readString(env, 'JWT_PUBLIC_KEY', '')
  if (inlinePrivate !== '' && inlinePublic !== '') {
    return {
      privateKeyPem: normalizePem(inlinePrivate),
      publicKeyPem: normalizePem(inlinePublic),
    }
  }

  const privateKeyPath = resolvePath(
    readString(env, 'JWT_PRIVATE_KEY_PATH', path.join(keysDir, PRIVATE_KEY_FILE_NAME)),
  )
  const publicKeyPath = resolvePath(
    readString(env, 'JWT_PUBLIC_KEY_PATH', path.join(keysDir, PUBLIC_KEY_FILE_NAME)),
  )
  if (fs.existsSync(privateKeyPath) && fs.existsSync(publicKeyPath)) {
    return {
      privateKeyPem: fs.readFileSync(privateKeyPath, 'utf8'),
      publicKeyPem: fs.readFileSync(publicKeyPath, 'utf8'),
    }
  }

  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: JWT_KEY_MODULUS_LENGTH,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  })
  ensureDirectory(path.dirname(privateKeyPath))
  ensureDirectory(path.dirname(publicKeyPath))
  writeTextFile(privateKeyPath, privateKey)
  writeTextFile(publicKeyPath, publicKey)
  return { privateKeyPem: privateKey, publicKeyPem: publicKey }
}

/** 把环境变量解析成不可变配置对象。所有字段都有安全默认值。 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig {
  const nodeEnv = readNodeEnv(env)
  const dataDir = resolvePath(readString(env, 'DATA_DIR', DEFAULT_DATA_DIR))
  const keysDir = resolvePath(readString(env, 'JWT_KEYS_DIR', DEFAULT_KEYS_DIR))
  const { privateKeyPem, publicKeyPem } = loadKeyPair(env, keysDir)
  const refreshTtlSeconds = readPositiveInteger(
    env,
    'REFRESH_TOKEN_TTL_SECONDS',
    AUTH_REFRESH_TOKEN_TTL_SECONDS,
  )

  return {
    nodeEnv,
    port: readNumber(env, 'PORT', DEFAULT_PORT),
    host: readString(env, 'HOST', DEFAULT_HOST),
    corsOrigins: readOrigins(env),
    dataDir,
    usersFilePath: path.join(dataDir, USERS_FILE_NAME),
    refreshSessionsFilePath: path.join(dataDir, REFRESH_SESSIONS_FILE_NAME),
    logDir: resolvePath(readString(env, 'LOG_DIR', DEFAULT_LOG_DIR)),
    logLevel: readLogLevel(env),
    logToFile: readBoolean(env, 'LOG_TO_FILE', nodeEnv !== 'test'),
    logMaxFileBytes: readPositiveInteger(env, 'LOG_MAX_FILE_BYTES', LOG_MAX_FILE_BYTES),
    logRetentionDays: readPositiveInteger(env, 'LOG_RETENTION_DAYS', LOG_RETENTION_DAYS),
    requestBodyLimit: readString(env, 'REQUEST_BODY_LIMIT', DEFAULT_BODY_LIMIT),
    requestTimeoutMs: readNumber(env, 'REQUEST_TIMEOUT_MS', DEFAULT_REQUEST_TIMEOUT_MS),
    trustProxyHops: readNonNegativeInteger(env, 'TRUST_PROXY_HOPS', DEFAULT_TRUST_PROXY_HOPS),
    jwt: {
      issuer: readString(env, 'JWT_ISSUER', AUTH_ISSUER),
      audiences: readAudiences(env),
      kid: readString(env, 'JWT_KID', DEFAULT_JWT_KID),
      privateKeyPem,
      publicKeyPem,
      accessTtlSeconds: readPositiveInteger(
        env,
        'ACCESS_TOKEN_TTL_SECONDS',
        AUTH_ACCESS_TOKEN_TTL_SECONDS,
      ),
      refreshTtlSeconds,
      rotateGraceSeconds: readPositiveInteger(
        env,
        'REFRESH_ROTATE_GRACE_SECONDS',
        AUTH_REFRESH_ROTATE_GRACE_SECONDS,
      ),
    },
    cookie: {
      name: AUTH_REFRESH_COOKIE_NAME,
      domain: readString(env, 'COOKIE_DOMAIN', '') || undefined,
      secure: readBoolean(env, 'COOKIE_SECURE', nodeEnv === 'production'),
      path: AUTH_REFRESH_COOKIE_PATH,
      maxAgeMs: refreshTtlSeconds * 1000,
    },
    rateLimit: {
      windowMs: readPositiveInteger(env, 'AUTH_RATE_LIMIT_WINDOW_MS', AUTH_RATE_LIMIT_WINDOW_MS),
      loginMax: readPositiveInteger(env, 'AUTH_LOGIN_RATE_LIMIT_MAX', AUTH_LOGIN_RATE_LIMIT_MAX),
      registerMax: readPositiveInteger(
        env,
        'AUTH_REGISTER_RATE_LIMIT_MAX',
        AUTH_REGISTER_RATE_LIMIT_MAX,
      ),
    },
  }
}
