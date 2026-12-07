import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

/** Write a readable JSON document atomically so a crash cannot truncate user data. */
export function writeJsonFileAtomically(filePath: string, value: unknown): void {
  const directory = path.dirname(filePath)
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 })
  const temporaryPath = path.join(
    directory,
    `${path.basename(filePath)}.${process.pid}.${randomUUID()}.tmp`,
  )

  try {
    fs.writeFileSync(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    })
    fs.renameSync(temporaryPath, filePath)
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.unlinkSync(temporaryPath)
    }
    throw error
  }
}
