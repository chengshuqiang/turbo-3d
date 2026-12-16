/** 日期时间格式化选项。 */
export interface DateTimeFormatOptions {
  /** BCP 47 语言标签，默认 `zh-CN`。 */
  locale?: string
  /** 值缺失或非法时展示的占位文本。 */
  fallback?: string
  /** 是否展示秒级时间。 */
  withSeconds?: boolean
}

/** 文本文件写入选项，透传 `node:fs` 的 flag / mode 语义。 */
export interface TextFileWriteOptions {
  /** 写入模式，例如 `wx` 表示文件已存在时失败。 */
  flag?: string
  /** 文件权限，默认 0o600。 */
  mode?: number
}
