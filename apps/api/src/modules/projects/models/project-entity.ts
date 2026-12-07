/** 仅用于一次性读取旧 SQLite 场景表的 Entity 结构。 */
export interface ProjectEntity {
  id: string
  user_id: string | null
  name: string
  description: string
  data: string
  created_at: string
  updated_at: string
}
