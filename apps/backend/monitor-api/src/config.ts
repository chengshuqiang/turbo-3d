import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'
import { AUTH_AUDIENCE_MONITOR_API, AUTH_ISSUER } from '@3d-studio/shared'
import {
  DEFAULT_CORS_ORIGINS,
  DEFAULT_DATA_RETENTION_DAYS,
  DEFAULT_HOST,
  DEFAULT_LOG_LEVEL,
  DEFAULT_LOG_MAX_FILE_BYTES,
  DEFAULT_LOG_RETENTION_DAYS,
  DEFAULT_PORT,
  DEFAULT_QUERY_MAX_REQUESTS,
  DEFAULT_QUERY_WINDOW_MS,
  LOG_LEVELS,
  MAX_DAILY_DATA_BYTES,
  MAX_REQUEST_BYTES,
  MAX_RETENTION_DAYS,
  MIN_QUERY_TOKEN_LENGTH,
} from '@/constants'
import type { LogLevel, MonitorConfig } from '@/types/config'

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(moduleDirectory, '..')

function readPositiveInteger(
  env: NodeJS.ProcessEnv,
  key: string,
  fallback: number,
  maximum = Number.MAX_SAFE_INTEGER,
  minimum = 1,
): number {
  const raw = env[key]
  if (raw === undefined || raw.trim() === '') {
    return fallback
  }
  const parsed = Number(raw)
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new Error(`${key} must be an integer between ${minimum} and ${maximum}`)
  }
  return parsed
}

function readRetentionDays(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  return readPositiveInteger(env, key, fallback, MAX_RETENTION_DAYS)
}

function resolveDirectory(env: NodeJS.ProcessEnv, key: string, defaultPath: string): string {
  const value = env[key]
  return value && value.trim() !== ''
    ? path.resolve(appDirectory, value.trim())
    : path.resolve(appDirectory, defaultPath)
}

function parseCorsOrigins(env: NodeJS.ProcessEnv): string[] {
  const value = env.MONITOR_CORS_ORIGINS
  if (!value || value.trim() === '') {
    return [...DEFAULT_CORS_ORIGINS]
  }
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return origins.length > 0 ? origins : [...DEFAULT_CORS_ORIGINS]
}

export function loadMonitorEnv(cwd = appDirectory): void {
  const envFile = path.join(cwd, '.env')
  if (fs.existsSync(envFile)) {
    process.loadEnvFile(envFile)
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): MonitorConfig {
  const port = readPositiveInteger(env, 'MONITOR_PORT', DEFAULT_PORT, 65_535)
  const queryToken = env.MONITOR_QUERY_TOKEN?.trim() ?? ''
  const isPlaceholder = /^(replace|change|example)/i.test(queryToken)
  if (queryToken !== '' && (queryToken.length < MIN_QUERY_TOKEN_LENGTH || isPlaceholder)) {
    throw new Error(
      `MONITOR_QUERY_TOKEN must be an independent random value of at least ${MIN_QUERY_TOKEN_LENGTH} characters (not the example placeholder). Leave it empty to accept JWT only.`,
    )
  }

  // 查询鉴权：静态令牌与 Access JWT 至少配置一种，否则大屏无法读取任何数据
  const jwtJwksUrl = env.MONITOR_JWT_JWKS_URL?.trim() || undefined
  if (!jwtJwksUrl && queryToken === '') {
    throw new Error(
      'Configure MONITOR_JWT_JWKS_URL (Access JWT verification) or MONITOR_QUERY_TOKEN (static token) before starting monitor-api.',
    )
  }
  if (jwtJwksUrl && !/^https?:\/\//i.test(jwtJwksUrl)) {
    throw new Error('MONITOR_JWT_JWKS_URL must be an absolute http(s) URL')
  }
  const logLevel = env.MONITOR_LOG_LEVEL?.trim() || DEFAULT_LOG_LEVEL
  if (!(LOG_LEVELS as readonly string[]).includes(logLevel)) {
    throw new Error('MONITOR_LOG_LEVEL must be info, warn, error, or silent')
  }

  return {
    host: env.MONITOR_HOST?.trim() || DEFAULT_HOST,
    port,
    corsOrigins: parseCorsOrigins(env),
    dataDir: resolveDirectory(env, 'MONITOR_DATA_DIR', 'data'),
    logDir: resolveDirectory(env, 'MONITOR_LOG_DIR', 'logs'),
    dataRetentionDays: readRetentionDays(
      env,
      'MONITOR_DATA_RETENTION_DAYS',
      DEFAULT_DATA_RETENTION_DAYS,
    ),
    logRetentionDays: readRetentionDays(
      env,
      'MONITOR_LOG_RETENTION_DAYS',
      DEFAULT_LOG_RETENTION_DAYS,
    ),
    logLevel: logLevel as LogLevel,
    maxLogFileBytes: readPositiveInteger(
      env,
      'MONITOR_LOG_MAX_FILE_BYTES',
      DEFAULT_LOG_MAX_FILE_BYTES,
      Number.MAX_SAFE_INTEGER,
      1024,
    ),
    queryToken,
    jwt: {
      jwksUrl: jwtJwksUrl,
      issuer: env.MONITOR_JWT_ISSUER?.trim() || AUTH_ISSUER,
      audience: env.MONITOR_JWT_AUDIENCE?.trim() || AUTH_AUDIENCE_MONITOR_API,
    },
    rateWindowMs: readPositiveInteger(env, 'MONITOR_RATE_WINDOW_MS', DEFAULT_QUERY_WINDOW_MS),
    rateMaxRequests: readPositiveInteger(
      env,
      'MONITOR_RATE_MAX_REQUESTS',
      DEFAULT_QUERY_MAX_REQUESTS,
    ),
    maxRequestBytes: readPositiveInteger(env, 'MONITOR_MAX_REQUEST_BYTES', MAX_REQUEST_BYTES),
    maxDailyDataBytes: readPositiveInteger(
      env,
      'MONITOR_MAX_DAILY_DATA_BYTES',
      MAX_DAILY_DATA_BYTES,
    ),
  }
}
