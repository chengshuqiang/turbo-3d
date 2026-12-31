import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { ensureDirectory, readJsonFile, writeJsonFileAtomically } from '@3d-studio/utils/node'
import { ApiError } from '@/common/api-error'
import { USER_FILE_FORMAT_VERSION } from '@/common/constant'
import type { UserEntity } from '@/modules/users/models/user-entity'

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
    ensureDirectory(path.dirname(filePath))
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

  isHealthy(): boolean {
    try {
      this.readFile()
      return true
    } catch {
      return false
    }
  }

  private readFile(): UserFile {
    const raw = readJsonFile<unknown>(this.filePath, '用户 JSON 文件')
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
