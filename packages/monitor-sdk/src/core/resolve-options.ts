import {
  DEFAULT_API_BATCH_SIZE,
  DEFAULT_BATCH_SIZE,
  DEFAULT_MAX_QUEUE_SIZE,
  DEFAULT_REPORT_INTERVAL_MS,
  MAX_APP_ID_LENGTH,
  MAX_APP_NAME_LENGTH,
  MAX_BATCH_SIZE_LIMIT,
  MAX_ENVIRONMENT_LENGTH,
  MAX_QUEUE_SIZE_LIMIT,
  MAX_REPORT_INTERVAL_MS,
} from '../constants.ts'
import type { MonitorOptions, ResolvedMonitorOptions } from '../types/options.ts'
import { boundedInteger, boundedRatio } from '../utils/number.ts'
import { sanitizeText } from '../utils/privacy.ts'

/** 归一化配置：补齐默认值并收敛非法输入，构造后不可变语义。 */
export function resolveMonitorOptions(options: MonitorOptions): ResolvedMonitorOptions {
  return {
    ...options,
    enabled: options.enabled !== false,
    appName: sanitizeText(options.appName, MAX_APP_NAME_LENGTH) || 'unknown',
    appId: sanitizeText(options.appId, MAX_APP_ID_LENGTH),
    environment: sanitizeText(options.environment, MAX_ENVIRONMENT_LENGTH) || 'unknown',
    sampleRate: boundedRatio(options.sampleRate, 1),
    reportIntervalMs: boundedInteger(
      options.reportIntervalMs,
      DEFAULT_REPORT_INTERVAL_MS,
      MAX_REPORT_INTERVAL_MS,
    ),
    batchSize: boundedInteger(options.batchSize, DEFAULT_BATCH_SIZE, MAX_BATCH_SIZE_LIMIT),
    maxQueueSize: boundedInteger(
      options.maxQueueSize,
      DEFAULT_MAX_QUEUE_SIZE,
      MAX_QUEUE_SIZE_LIMIT,
    ),
    capturePerformance: options.capturePerformance ?? true,
    captureErrors: options.captureErrors ?? true,
    captureDevice: options.captureDevice ?? true,
    captureApi: options.captureApi ?? false,
    apiBatchSize: boundedInteger(
      options.apiBatchSize,
      DEFAULT_API_BATCH_SIZE,
      MAX_BATCH_SIZE_LIMIT,
    ),
  }
}
