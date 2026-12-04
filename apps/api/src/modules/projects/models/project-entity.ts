/** `projects` 表的 Entity 结构（字段名与 SQLite 列一致）。 */
export interface ProjectEntity {
  id: string
  user_id: string
  name: string
  description: string
  data: string
  created_at: string
  updated_at: string
}
