import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { AUTH_AUDIENCE_API, AUTH_ISSUER } from '@3d-studio/shared'
import type { LevelWithSilent } from 'pino'
import {
  DEFAULT_BODY_LIMIT,
  DEFAULT_CORS_ORIGIN,
  DEFAULT_DATA_DIR,
  DEFAULT_DB_FILE_NAME,
  DEFAULT_HOST,
  DEFAULT_JWT_JWKS_URL,
  DEFAULT_LOG_DIR,
  DEFAULT_LOG_LEVEL,
  LOG_MAX_FILE_BYTES,
  LOG_RETENTION_DAYS,
  DEFAULT_NODE_ENV,
  DEFAULT_PORT,
  DEFAULT_REQUEST_TIMEOUT_MS,
  DEFAULT_TRUST_PROXY_HOPS,
} from '@/common/constant'
import type { AppConfig, NodeEnv } from '@/types/index'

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

function readAudiences(env: NodeJS.ProcessEnv): string[] {
  const raw = readString(env, 'JWT_AUDIENCE', AUTH_AUDIENCE_API)
  const audiences = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
  return audiences.length > 0 ? audiences : [AUTH_AUDIENCE_API]
}

function readOrigins(env: NodeJS.ProcessEnv): string[] {
  const raw = readString(env, 'CORS_ORIGIN', DEFAULT_CORS_ORIGIN)
  const origins = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
  return origins.length > 0 ? origins : [DEFAULT_CORS_ORIGIN]
}

function resolvePath(value: string): string {
  return path.isAbsolute(value) ? value : path.resolve(process.cwd(), value)
}

/** 把环境变量解析成不可变配置对象。所有字段都有安全默认值。 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = readNodeEnv(env)
  const dataDir = resolvePath(readString(env, 'DATA_DIR', DEFAULT_DATA_DIR))
  const dbFileName = readString(env, 'DB_FILE_NAME', DEFAULT_DB_FILE_NAME)

  return {
    nodeEnv,
    port: readNumber(env, 'PORT', DEFAULT_PORT),
    host: readString(env, 'HOST', DEFAULT_HOST),
    corsOrigins: readOrigins(env),
    dataDir,
    projectsDir: path.join(dataDir, 'projects'),
    assetsDir: path.join(dataDir, 'assets'),
    legacyDbFilePath: path.join(dataDir, dbFileName),
    logDir: resolvePath(readString(env, 'LOG_DIR', DEFAULT_LOG_DIR)),
    logLevel: readLogLevel(env),
    logToFile: readBoolean(env, 'LOG_TO_FILE', nodeEnv !== 'test'),
    logMaxFileBytes: readPositiveInteger(env, 'LOG_MAX_FILE_BYTES', LOG_MAX_FILE_BYTES),
    logRetentionDays: readPositiveInteger(env, 'LOG_RETENTION_DAYS', LOG_RETENTION_DAYS),
    requestBodyLimit: readString(env, 'REQUEST_BODY_LIMIT', DEFAULT_BODY_LIMIT),
    requestTimeoutMs: readNumber(env, 'REQUEST_TIMEOUT_MS', DEFAULT_REQUEST_TIMEOUT_MS),
    trustProxyHops: readNonNegativeInteger(env, 'TRUST_PROXY_HOPS', DEFAULT_TRUST_PROXY_HOPS),
    jwtJwksUrl: readString(env, 'JWT_JWKS_URL', DEFAULT_JWT_JWKS_URL),
    jwtIssuer: readString(env, 'JWT_ISSUER', AUTH_ISSUER),
    jwtAudiences: readAudiences(env),
  }
}
