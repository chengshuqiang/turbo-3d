/** SQLite 持久化模型；password_hash 永远不能直接映射到 API 响应。 */
export interface UserEntity {
  id: string
  email: string
  password_hash: string
  created_at: string
}
