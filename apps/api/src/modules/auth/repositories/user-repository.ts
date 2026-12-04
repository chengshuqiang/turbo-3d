import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { ApiError } from '../../../common/api-error.js'
import { withTransaction } from '../../../db/database.js'
import type { UserEntity } from '../models/user-entity.js'

const USER_COLUMNS = 'id, email, password_hash, created_at'
const FIND_BY_EMAIL_SQL = `SELECT ${USER_COLUMNS} FROM users WHERE email = ?`
const FIND_BY_ID_SQL = `SELECT ${USER_COLUMNS} FROM users WHERE id = ?`
const INSERT_SQL = 'INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)'

/** 仅封装用户持久化；新注册的首个用户接管迁移前保留的无主本地项目。 */
export class UserRepository {
  private readonly db: DatabaseSync

  constructor(db: DatabaseSync) {
    this.db = db
  }

  findByEmail(email: string): UserEntity | null {
    const row = this.db.prepare(FIND_BY_EMAIL_SQL).get(email.trim().toLowerCase()) as
      UserEntity | undefined
    return row ?? null
  }

  findById(id: string): UserEntity | null {
    const row = this.db.prepare(FIND_BY_ID_SQL).get(id) as UserEntity | undefined
    return row ?? null
  }

  create(email: string, passwordHash: string): UserEntity {
    return withTransaction(this.db, () => {
      const normalizedEmail = email.trim().toLowerCase()
      if (this.findByEmail(normalizedEmail)) {
        throw ApiError.conflict()
      }

      const user: UserEntity = {
        id: randomUUID(),
        email: normalizedEmail,
        password_hash: passwordHash,
        created_at: new Date().toISOString(),
      }
      this.db.prepare(INSERT_SQL).run(user.id, user.email, user.password_hash, user.created_at)
      this.db.prepare('UPDATE projects SET user_id = ? WHERE user_id IS NULL').run(user.id)
      return user
    })
  }
}
