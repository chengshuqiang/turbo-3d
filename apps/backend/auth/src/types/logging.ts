/** 日志相关类型。 */

/** 按天轮转日志流的可选项。 */
export interface DailyLogStreamOptions {
  logDir: string
  maxFileBytes: number
  retentionDays: number
  now?: () => Date
  cleanupIntervalMs?: number
}
