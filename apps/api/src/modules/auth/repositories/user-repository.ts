import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { ApiError } from '../../../common/api-error.js'
import { writeJsonFileAtomically } from '../../../common/json-file.js'
import type { UserEntity } from '../models/user-entity.js'

const USER_FILE_FORMAT_VERSION = 1
const userRecordSchema = z.strictObject({
  id: z.uuid(),
  email: z.email(),
  passwordHash: z.string().min(1),
  createdAt: z.iso.datetime(),
})
const userFileSchema = z
  .strictObject({
    formatVersion: z.literal(USER_FILE_FORMAT_VERSION),
    users: z.array(userRecordSchema),
  })
  .superRefine((file, context) => {
    const seenEmails = new Set<string>()
    for (const [index, user] of file.users.entries()) {
      const email = user.email.toLowerCase()
      if (seenEmails.has(email)) {
        context.addIssue({
          code: 'custom',
          path: ['users', index, 'email'],
          message: '用户文件中存在重复邮箱',
        })
      }
      seenEmails.add(email)
    }
  })

type UserRecord = z.infer<typeof userRecordSchema>
type UserFile = z.infer<typeof userFileSchema>

export interface LegacyUserRecord {
  id: string
  email: string
  password_hash: string
  created_at: string
}

function toEntity(user: UserRecord): UserEntity {
  return {
    id: user.id,
    email: user.email,
    password_hash: user.passwordHash,
    created_at: user.createdAt,
  }
}

/** 用户资料与 bcrypt 哈希保存到本地 JSON；绝不存储明文密码。 */
export class UserRepository {
  private readonly filePath: string

  constructor(filePath: string) {
    this.filePath = filePath
    fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 })
    if (!fs.existsSync(filePath)) {
      this.writeFile({ formatVersion: USER_FILE_FORMAT_VERSION, users: [] })
    }
  }

  findByEmail(email: string): UserEntity | null {
    const normalizedEmail = email.trim().toLowerCase()
    const user = this.readFile().users.find(
      (record) => record.email.toLowerCase() === normalizedEmail,
    )
    return user ? toEntity(user) : null
  }

  findById(id: string): UserEntity | null {
    const user = this.readFile().users.find((record) => record.id === id)
    return user ? toEntity(user) : null
  }

  create(email: string, passwordHash: string): UserEntity {
    const file = this.readFile()
    const normalizedEmail = email.trim().toLowerCase()
    if (file.users.some((record) => record.email.toLowerCase() === normalizedEmail)) {
      throw ApiError.conflict()
    }

    const user = userRecordSchema.parse({
      id: randomUUID(),
      email: normalizedEmail,
      passwordHash,
      createdAt: new Date().toISOString(),
    })
    this.writeFile({ ...file, users: [...file.users, user] })
    return toEntity(user)
  }

  findFirstUserId(): string | null {
    const [firstUser] = this.readFile()
      .users.slice()
      .sort(
        (left, right) =>
          left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id),
      )
    return firstUser?.id ?? null
  }

  importLegacyUsers(rows: readonly LegacyUserRecord[]): void {
    const file = this.readFile()
    const users = [...file.users]
    const ids = new Set(users.map((user) => user.id))
    const emails = new Set(users.map((user) => user.email.toLowerCase()))

    for (const row of rows) {
      if (ids.has(row.id)) {
        continue
      }
      const email = row.email.trim().toLowerCase()
      if (emails.has(email)) {
        throw new Error('旧 SQLite 用户与现有 JSON 用户邮箱冲突，迁移已停止')
      }
      const user = userRecordSchema.parse({
        id: row.id,
        email,
        passwordHash: row.password_hash,
        createdAt: row.created_at,
      })
      users.push(user)
      ids.add(user.id)
      emails.add(user.email.toLowerCase())
    }

    if (users.length !== file.users.length) {
      this.writeFile({ ...file, users })
    }
  }

  isHealthy(): boolean {
    try {
      this.readFile()
      return true
    } catch {
      return false
    }
  }

  private readFile(): UserFile {
    let raw: unknown
    try {
      raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as unknown
    } catch (error) {
      throw new Error('用户 JSON 文件无法读取或解析', { cause: error })
    }
    const parsed = userFileSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error('用户 JSON 文件结构无效', { cause: parsed.error })
    }
    return parsed.data
  }

  private writeFile(file: UserFile): void {
    writeJsonFileAtomically(this.filePath, userFileSchema.parse(file))
  }
}
