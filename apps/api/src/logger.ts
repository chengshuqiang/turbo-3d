import fs from 'node:fs'
import path from 'node:path'
import pino from 'pino'
import type { DestinationStream, Level, Logger, StreamEntry } from 'pino'
import {
  LOG_FILE_NAME,
  LOG_REDACT_PATHS,
  SERVICE_NAME,
  SERVICE_VERSION,
} from './common/constant.js'
import type { AppConfig } from './types/index.js'

/** 开发环境的可读输出配置。 */
const PRETTY_OPTIONS = {
  colorize: true,
  translateTime: 'SYS:HH:MM:ss',
  ignore: 'pid,hostname,service,version',
} as const

/**
 * 创建结构化日志器：
 * - development：stdout 使用 pino-pretty 便于阅读
 * - production：stdout 输出单行 JSON，便于采集
 * - logToFile：额外写入 LOG_DIR/api.log
 */
export function createLogger(config: AppConfig): Logger {
  // 静默模式直接返回空实现，避免创建无意义的输出流
  if (config.logLevel === 'silent') {
    return pino({ level: 'silent' })
  }

  const streamLevel: Level = config.logLevel
  const streams: StreamEntry[] = []

  if (config.nodeEnv === 'development') {
    streams.push({
      level: streamLevel,
      stream: pino.transport({
        target: 'pino-pretty',
        options: PRETTY_OPTIONS,
      }) as DestinationStream,
    })
  } else {
    streams.push({
      level: streamLevel,
      stream: pino.destination({ dest: 1, sync: false }),
    })
  }

  if (config.logToFile) {
    fs.mkdirSync(config.logDir, { recursive: true })
    streams.push({
      level: streamLevel,
      stream: pino.destination({
        dest: path.join(config.logDir, LOG_FILE_NAME),
        mkdir: true,
        sync: false,
      }),
    })
  }

  return pino(
    {
      base: { service: SERVICE_NAME, version: SERVICE_VERSION },
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: { paths: [...LOG_REDACT_PATHS], censor: '[redacted]' },
    },
    pino.multistream(streams),
  )
}

/** 测试环境使用的静默日志器，避免用例输出噪音。 */
export function createSilentLogger(): Logger {
  return pino({ level: 'silent' })
}
