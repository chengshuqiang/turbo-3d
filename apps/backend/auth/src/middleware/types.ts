/** HTTP 中间件内部类型。 */

/** body-parser 抛出的 4xx 错误形状，用于把非法 JSON 映射成 VALIDATION_ERROR。 */
export interface BodyParserError extends Error {
  type?: string
}
