import type { DatabaseSync } from 'node:sqlite'
import session from 'express-session'
import { AUTH_SESSION_MAX_AGE_MS } from '../../../common/constant.js'

interface SessionRow {
  sess: string
  expires_at: number
}

function isSessionData(value: unknown): value is session.SessionData {
  if (typeof value !== 'object' || value === null || !('cookie' in value)) {
    return false
  }
  const record = value as Record<string, unknown>
  if (typeof record.cookie !== 'object' || record.cookie === null) {
    return false
  }
  return (
    (record.userId === undefined || typeof record.userId === 'string') &&
    (record.csrfToken === undefined || typeof record.csrfToken === 'string')
  )
}

function expiresAt(data: session.SessionData): number {
  const expiry = data.cookie.expires
  if (expiry instanceof Date) {
    return expiry.getTime()
  }
  const maxAge = data.cookie.maxAge
  return Date.now() + (typeof maxAge === 'number' ? maxAge : AUTH_SESSION_MAX_AGE_MS)
}

/** 基于应用共享 SQLite 连接的服务端会话存储，不使用生产不适用的 MemoryStore。 */
export class SqliteSessionStore extends session.Store {
  private readonly db: DatabaseSync

  constructor(db: DatabaseSync) {
    super()
    this.db = db
    this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
  }

  get(sid: string, callback: (error: unknown, data?: session.SessionData | null) => void): void {
    try {
      const row = this.db
        .prepare('SELECT sess, expires_at FROM sessions WHERE sid = ?')
        .get(sid) as SessionRow | undefined
      if (!row) {
        callback(null, null)
        return
      }
      if (row.expires_at <= Date.now()) {
        this.db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid)
        callback(null, null)
        return
      }

      const stored: unknown = JSON.parse(row.sess)
      if (!isSessionData(stored)) {
        this.db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid)
        callback(null, null)
        return
      }
      callback(null, stored)
    } catch (error) {
      callback(error)
    }
  }

  set(sid: string, data: session.SessionData, callback?: (error?: unknown) => void): void {
    try {
      this.db
        .prepare(
          `INSERT INTO sessions (sid, sess, expires_at) VALUES (?, ?, ?)
           ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expires_at = excluded.expires_at`,
        )
        .run(sid, JSON.stringify(data), expiresAt(data))
      callback?.()
    } catch (error) {
      callback?.(error)
    }
  }

  destroy(sid: string, callback?: (error?: unknown) => void): void {
    try {
      this.db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid)
      callback?.()
    } catch (error) {
      callback?.(error)
    }
  }

  override touch(sid: string, data: session.SessionData, callback?: () => void): void {
    try {
      this.db.prepare('UPDATE sessions SET expires_at = ? WHERE sid = ?').run(expiresAt(data), sid)
      callback?.()
    } catch (error) {
      this.emit('error', error)
      callback?.()
    }
  }

  override length(callback: (error: unknown, length?: number) => void): void {
    try {
      this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
      const row = this.db.prepare('SELECT COUNT(*) AS count FROM sessions').get() as
        { count?: number | bigint } | undefined
      callback(null, Number(row?.count ?? 0))
    } catch (error) {
      callback(error)
    }
  }

  override clear(callback?: (error?: unknown) => void): void {
    try {
      this.db.prepare('DELETE FROM sessions').run()
      callback?.()
    } catch (error) {
      callback?.(error)
    }
  }
}
