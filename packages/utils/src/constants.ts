/**
 * 通用工具常量。
 * 规则：跨应用复用的时间换算、格式与文件权限数值统一放这里，
 * 业务代码禁止再写字面量，避免出现多份「一天的毫秒数」。
 */

/** 时间换算：全项目以毫秒为基准。 */
export const SECOND_MS = 1_000
export const MINUTE_MS = 60 * SECOND_MS
export const HOUR_MS = 60 * MINUTE_MS
export const DAY_MS = 24 * HOUR_MS

/** `YYYY-MM-DD` 的严格校验规则与长度。 */
export const UTC_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
export const UTC_DATE_LENGTH = 10

/** 默认展示语言与空值占位文本。 */
export const DEFAULT_LOCALE = 'zh-CN'
export const EMPTY_TEXT = '—'

/** 百分比与时长的展示精度（小数位）。 */
export const PERCENT_DECIMAL_PLACES = 1
export const DURATION_DECIMAL_PLACES = 1

/** 本地数据文件权限：仅当前用户可读写。 */
export const PRIVATE_DIRECTORY_MODE = 0o700
export const PRIVATE_FILE_MODE = 0o600

/** JSON 落盘缩进空格数。 */
export const JSON_INDENT_SPACES = 2
