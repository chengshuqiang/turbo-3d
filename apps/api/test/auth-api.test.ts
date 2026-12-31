import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import request from 'supertest'
import { API_PREFIX, AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import type { AuthSessionResponse, CsrfTokenResponse, ProjectListData } from '@3d-studio/shared'
import {
  createAuthenticatedAgent,
  createTestContext,
  type TestContext,
} from './helpers/create-test-context.ts'

const AUTH_URL = `${API_PREFIX}/auth`
const PROJECTS_URL = `${API_PREFIX}/projects`
const TEST_PASSWORD = 'test-password-1234'

/** 从统一响应外壳中取出业务数据。 */
function dataOf<T>(response: { body: unknown }): T {
  return (response.body as { data: T }).data
}

describe('authentication API', () => {
  let context: TestContext

  beforeEach(() => {
    context = createTestContext()
  })

  afterEach(() => {
    context.cleanup()
  })

  it('registers a user, stores only a password hash, and restores the session', async () => {
    const agent = request.agent(context.app)
    const csrf = await agent.get(`${AUTH_URL}/csrf`).expect(200)
    const response = await agent
      .post(`${AUTH_URL}/register`)
      .set(AUTH_CSRF_HEADER_NAME, dataOf<CsrfTokenResponse>(csrf).csrfToken)
      .send({ email: 'new-user@example.test', password: TEST_PASSWORD })
      .expect(201)

    const session = dataOf<AuthSessionResponse>(response)
    expect(session.user.email).toBe('new-user@example.test')
    expect(session.csrfToken).toBeTruthy()
    expect(response.text).not.toContain('password_hash')
    expect(response.text).not.toContain(TEST_PASSWORD)

    const userFile = JSON.parse(
      fs.readFileSync(path.join(context.dataDir, 'users.json'), 'utf8'),
    ) as { users: Array<{ email: string; passwordHash: string }> }
    const storedUser = userFile.users.find((user) => user.email === session.user.email)
    expect(storedUser).toBeDefined()
    expect(storedUser?.passwordHash).not.toBe(TEST_PASSWORD)
    expect(storedUser?.passwordHash).toMatch(/^\$2[aby]\$/)
    expect(fs.existsSync(path.join(context.dataDir, 'sessions.json'))).toBe(true)

    const restored = await agent.get(`${AUTH_URL}/me`).expect(200)
    expect(dataOf<AuthSessionResponse>(restored).user.id).toBe(session.user.id)
  })

  it('requires a valid CSRF token for state-changing requests', async () => {
    const agent = request.agent(context.app)
    await agent.get(`${AUTH_URL}/csrf`).expect(200)
    const response = await agent
      .post(`${AUTH_URL}/register`)
      .send({ email: 'csrf@example.test', password: TEST_PASSWORD })
      .expect(403)

    expect(response.body.code).toBe(403)
  })

  it('rejects weak passwords and duplicate email registrations', async () => {
    const first = request.agent(context.app)
    const firstCsrf = await first.get(`${AUTH_URL}/csrf`).expect(200)
    await first
      .post(`${AUTH_URL}/register`)
      .set(AUTH_CSRF_HEADER_NAME, dataOf<CsrfTokenResponse>(firstCsrf).csrfToken)
      .send({ email: 'duplicate@example.test', password: 'short' })
      .expect(400)

    await createAuthenticatedAgent(context.app, 'duplicate@example.test')
    const second = request.agent(context.app)
    const secondCsrf = await second.get(`${AUTH_URL}/csrf`).expect(200)
    const duplicate = await second
      .post(`${AUTH_URL}/register`)
      .set(AUTH_CSRF_HEADER_NAME, dataOf<CsrfTokenResponse>(secondCsrf).csrfToken)
      .send({ email: 'duplicate@example.test', password: TEST_PASSWORD })
      .expect(409)

    expect(duplicate.body.code).toBe(409)
  })

  it('does not disclose whether a login email exists', async () => {
    const { agent, csrfToken } = await createAuthenticatedAgent(context.app)
    await agent.post(`${AUTH_URL}/logout`).set(AUTH_CSRF_HEADER_NAME, csrfToken).expect(200)

    const freshAgent = request.agent(context.app)
    const csrf = await freshAgent.get(`${AUTH_URL}/csrf`).expect(200)
    const invalidEmail = await freshAgent
      .post(`${AUTH_URL}/login`)
      .set(AUTH_CSRF_HEADER_NAME, dataOf<CsrfTokenResponse>(csrf).csrfToken)
      .send({ email: 'missing@example.test', password: TEST_PASSWORD })
      .expect(401)
    const wrongPassword = await freshAgent
      .post(`${AUTH_URL}/login`)
      .set(AUTH_CSRF_HEADER_NAME, dataOf<CsrfTokenResponse>(csrf).csrfToken)
      .send({ email: 'modeler@example.test', password: 'wrong-password-123' })
      .expect(401)

    expect(invalidEmail.body.code).toBe(wrongPassword.body.code)
    expect(invalidEmail.body.msg).toBe(wrongPassword.body.msg)
  })

  it('invalidates the server session on logout', async () => {
    const { agent, csrfToken } = await createAuthenticatedAgent(context.app)
    await agent.post(`${AUTH_URL}/logout`).set(AUTH_CSRF_HEADER_NAME, csrfToken).expect(200)
    await agent.get(`${AUTH_URL}/me`).expect(401)
    await agent.get(PROJECTS_URL).expect(401)
  })

  it('prevents one user from reading or changing another user’s projects', async () => {
    const owner = await createAuthenticatedAgent(context.app, 'owner@example.test')
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_CSRF_HEADER_NAME, owner.csrfToken)
      .send({ name: 'Owner project' })
      .expect(201)
    const projectId = dataOf<{ id: string }>(created).id
    const other = await createAuthenticatedAgent(context.app, 'other@example.test')

    await other.agent
      .get(PROJECTS_URL)
      .expect(200)
      .expect((response) => {
        const items = dataOf<ProjectListData>(response).list
        expect(items.map((item) => item.id)).not.toContain(projectId)
        expect(items).toHaveLength(1)
        expect(items[0]?.name).toBe('我的汽车')
      })
    await other.agent.get(`${PROJECTS_URL}/${projectId}`).expect(404)
    await other.agent
      .put(`${PROJECTS_URL}/${projectId}`)
      .set(AUTH_CSRF_HEADER_NAME, other.csrfToken)
      .send({ name: 'Hijacked project' })
      .expect(404)
    await other.agent
      .delete(`${PROJECTS_URL}/${projectId}`)
      .set(AUTH_CSRF_HEADER_NAME, other.csrfToken)
      .expect(404)

    await owner.agent.get(`${PROJECTS_URL}/${projectId}`).expect(200)
  })

  it('rate limits repeated login attempts', async () => {
    const agent = request.agent(context.app)
    const csrf = await agent.get(`${AUTH_URL}/csrf`).expect(200)
    const csrfToken = dataOf<CsrfTokenResponse>(csrf).csrfToken
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await agent
        .post(`${AUTH_URL}/login`)
        .set(AUTH_CSRF_HEADER_NAME, csrfToken)
        .send({ email: 'limited@example.test', password: TEST_PASSWORD })
        .expect(401)
    }

    const limited = await agent
      .post(`${AUTH_URL}/login`)
      .set(AUTH_CSRF_HEADER_NAME, csrfToken)
      .send({ email: 'limited@example.test', password: TEST_PASSWORD })
      .expect(429)
    expect(limited.body.code).toBe(429)
  }, 15_000)
})

describe('session cookie security', () => {
  it('sets secure HttpOnly SameSite cookies in production behind a trusted proxy', async () => {
    const productionContext = createTestContext({
      nodeEnv: 'production',
      trustProxyHops: 1,
    })
    try {
      const response = await request(productionContext.app)
        .get(`${AUTH_URL}/csrf`)
        .set('x-forwarded-proto', 'https')
        .expect(200)
      const cookies = String(response.headers['set-cookie'])

      expect(cookies).toContain('HttpOnly')
      expect(cookies).toContain('Secure')
      expect(cookies).toContain('SameSite=Lax')
    } finally {
      productionContext.cleanup()
    }
  })
})
