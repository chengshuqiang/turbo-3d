import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { claimUnownedProjects } from '@/db/claim-unowned-projects'
import {
  PROJECT_FILE_FORMAT_VERSION,
  projectFileSchema,
} from '@/modules/projects/models/project-file'
import { createTestContext } from './helpers/create-test-context.ts'

const tempDirs: string[] = []

function createTempDir(): string {
  const dir = path.join(os.tmpdir(), `3d-studio-claim-${randomUUID()}`)
  fs.mkdirSync(dir, { recursive: true })
  tempDirs.push(dir)
  return dir
}

function writeProject(projectsDir: string, userId: string | null): string {
  const project = projectFileSchema.parse({
    formatVersion: PROJECT_FILE_FORMAT_VERSION,
    id: randomUUID(),
    userId,
    name: '历史项目',
    description: '',
    visibility: 'private',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    objects: [],
    groups: [],
    camera: null,
  })
  const filePath = path.join(projectsDir, `${project.id}.json`)
  fs.writeFileSync(filePath, JSON.stringify(project, null, 2), 'utf8')
  return filePath
}

function writeUsers(usersFilePath: string, users: { id: string; createdAt: string }[]): void {
  fs.writeFileSync(
    usersFilePath,
    JSON.stringify({
      formatVersion: 1,
      users: users.map((user) => ({
        ...user,
        email: `${user.id}@example.test`,
        passwordHash: 'hash',
      })),
    }),
    'utf8',
  )
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('requireAccessToken', () => {
  it('returns 401 with a Bearer challenge when the token is missing', async () => {
    const context = createTestContext()
    try {
      const response = await request(context.app).get('/api/v1/projects')
      expect(response.status).toBe(401)
      expect(response.headers['www-authenticate']).toBe('Bearer realm="3d-studio"')
    } finally {
      context.cleanup()
    }
  })
})

describe('claimUnownedProjects', () => {
  it('assigns unowned projects to the earliest user and stays idempotent', () => {
    const dir = createTempDir()
    const projectsDir = path.join(dir, 'projects')
    const usersFilePath = path.join(dir, 'users.json')
    fs.mkdirSync(projectsDir, { recursive: true })

    const earliestUserId = randomUUID()
    const laterUserId = randomUUID()
    writeUsers(usersFilePath, [
      { id: laterUserId, createdAt: '2026-02-01T00:00:00.000Z' },
      { id: earliestUserId, createdAt: '2026-01-01T00:00:00.000Z' },
    ])
    const unownedPath = writeProject(projectsDir, null)
    const ownedPath = writeProject(projectsDir, laterUserId)

    const first = claimUnownedProjects({ projectsDir, usersFilePath })
    expect(first).toEqual({ ownerId: earliestUserId, claimed: 1 })
    expect(JSON.parse(fs.readFileSync(unownedPath, 'utf8')).userId).toBe(earliestUserId)
    expect(JSON.parse(fs.readFileSync(ownedPath, 'utf8')).userId).toBe(laterUserId)

    const second = claimUnownedProjects({ projectsDir, usersFilePath })
    expect(second).toEqual({ ownerId: earliestUserId, claimed: 0 })
  })

  it('reports no owner when the users file is empty', () => {
    const dir = createTempDir()
    const projectsDir = path.join(dir, 'projects')
    const usersFilePath = path.join(dir, 'users.json')
    fs.mkdirSync(projectsDir, { recursive: true })
    writeUsers(usersFilePath, [])

    expect(claimUnownedProjects({ projectsDir, usersFilePath })).toEqual({
      ownerId: null,
      claimed: 0,
    })
  })
})
