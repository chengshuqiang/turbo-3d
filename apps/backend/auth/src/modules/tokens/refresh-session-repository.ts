import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { ensureDirectory, readJsonFile, writeJsonFileAtomically } from '@3d-studio/utils/node'
import {
  REFRESH_SESSION_FILE_FORMAT_VERSION,
  REFRESH_SESSION_STATUS_ACTIVE,
  REFRESH_SESSION_STATUS_REVOKED,
  REFRESH_SESSION_STATUS_ROTATED,
} from '@/common/constant'
import type { RefreshSessionCreateInput, RefreshSessionRecord } from '@/modules/tokens/types'

const sessionRecordSchema = z.strictObject({
  jtiHash: z.string().min(1),
  familyId: z.uuid(),
  userId: z.uuid(),
  status: z.enum([
    REFRESH_SESSION_STATUS_ACTIVE,
    REFRESH_SESSION_STATUS_ROTATED,
    REFRESH_SESSION_STATUS_REVOKED,
  ]),
  issuedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  rotatedAt: z.iso.datetime().nullable(),
  rotatedTo: z.string().min(1).nullable(),
  userAgentHash: z.string().min(1).nullable(),
  createdIp: z.string().min(1).nullable(),
})
const sessionFileSchema = z.strictObject({
  formatVersion: z.literal(REFRESH_SESSION_FILE_FORMAT_VERSION),
  sessions: z.array(sessionRecordSchema),
})

type SessionFile = z.infer<typeof sessionFileSchema>

/** 刷新会话仓储：JSON 落盘，写操作先清理过期记录。 */
export class RefreshSessionRepository {
  private readonly filePath: string

  constructor(filePath: string) {
    this.filePath = filePath
    ensureDirectory(path.dirname(filePath))
    if (!fs.existsSync(filePath)) {
      this.writeFile({ formatVersion: REFRESH_SESSION_FILE_FORMAT_VERSION, sessions: [] })
    }
    this.removeExpired(new Date())
  }

  create(input: RefreshSessionCreateInput): void {
    const file = this.prune(this.readFile(), new Date())
    const record: RefreshSessionRecord = {
      ...input,
      status: REFRESH_SESSION_STATUS_ACTIVE,
      rotatedAt: null,
      rotatedTo: null,
    }
    this.writeFile({ ...file, sessions: [...file.sessions, record] })
  }

  findByJtiHash(jtiHash: string): RefreshSessionRecord | null {
    return this.readFile().sessions.find((item) => item.jtiHash === jtiHash) ?? null
  }

  /** 把旧记录标记为已轮换，并记录轮换目标，供重放检测使用。 */
  markRotated(jtiHash: string, rotatedTo: string, rotatedAt: string): void {
    const file = this.readFile()
    this.writeFile({
      ...file,
      sessions: file.sessions.map((item) =>
        item.jtiHash === jtiHash
          ? { ...item, status: REFRESH_SESSION_STATUS_ROTATED, rotatedAt, rotatedTo }
          : item,
      ),
    })
  }

  /** 撤销整个令牌族：检测到重放或用户登出时调用。 */
  revokeFamily(familyId: string): void {
    const file = this.readFile()
    this.writeFile({
      ...file,
      sessions: file.sessions.map((item) =>
        item.familyId === familyId ? { ...item, status: REFRESH_SESSION_STATUS_REVOKED } : item,
      ),
    })
  }

  removeExpired(now: Date): void {
    const file = this.readFile()
    const pruned = this.prune(file, now)
    if (pruned.sessions.length !== file.sessions.length) {
      this.writeFile(pruned)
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

  private prune(file: SessionFile, now: Date): SessionFile {
    const cutoff = now.getTime()
    return {
      ...file,
      sessions: file.sessions.filter((item) => Date.parse(item.expiresAt) > cutoff),
    }
  }

  private readFile(): SessionFile {
    const raw = readJsonFile<unknown>(this.filePath, '刷新会话 JSON 文件')
    const parsed = sessionFileSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error('刷新会话 JSON 文件结构无效', { cause: parsed.error })
    }
    return parsed.data
  }

  private writeFile(file: SessionFile): void {
    writeJsonFileAtomically(this.filePath, sessionFileSchema.parse(file))
  }
}
