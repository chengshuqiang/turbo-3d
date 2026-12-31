import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import {
  AUTH_CLIENT_HEADER_NAME,
  AUTH_CLIENT_HEADER_VALUE,
  AUTH_REFRESH_COOKIE_NAME,
} from '@3d-studio/shared'
import {
  TEST_ORIGIN,
  TEST_PASSWORD,
  createAuthContext,
  hasClearedRefreshCookie,
  readRefreshCookie,
} from './helpers/create-auth-context.ts'
import type { AuthTestContext } from './helpers/create-auth-context.ts'

const credentialHeaders = {
  [AUTH_CLIENT_HEADER_NAME]: AUTH_CLIENT_HEADER_VALUE,
  Origin: TEST_ORIGIN,
}

describe('auth service', () => {
  let context: AuthTestContext

  beforeAll(async () => {
    context = await createAuthContext()
  })

  afterAll(() => {
    context.cleanup()
  })

  it('exposes a health endpoint and the JWKS document', async () => {
    const health = await request(context.app).get('/health')
    expect(health.status).toBe(200)
    expect(health.body.data.status).toBe('ok')

    const jwks = await request(context.app).get('/api/v1/auth/.well-known/jwks.json')
    expect(jwks.status).toBe(200)
    expect(jwks.body.keys[0].kid).toBe('test-kid')
  })

  it('registers a user, sets the refresh cookie and returns a usable access token', async () => {
    const response = await request(context.app)
      .post('/api/v1/auth/register')
      .send({ email: 'new-user@example.test', password: TEST_PASSWORD })

    expect(response.status).toBe(201)
    expect(response.body.data.accessToken).toMatch(/^Bearer /)
    expect(response.body.data.expiresIn).toBe(1800)
    expect(response.body.data.user.email).toBe('new-user@example.test')

    const cookie = readRefreshCookie(response)
    expect(cookie.startsWith(`${AUTH_REFRESH_COOKIE_NAME}=`)).toBe(true)

    const me = await request(context.app)
      .get('/api/v1/auth/me')
      .set('Authorization', response.body.data.accessToken)

    expect(me.status).toBe(200)
    expect(me.body.data.email).toBe('new-user@example.test')
  })

  it('rejects duplicate registration', async () => {
    const response = await request(context.app)
      .post('/api/v1/auth/register')
      .send({ email: 'new-user@example.test', password: TEST_PASSWORD })

    expect(response.status).toBe(409)
  })

  it('logs in with valid credentials and rejects wrong passwords without leaking user existence', async () => {
    const wrongPassword = await request(context.app)
      .post('/api/v1/auth/login')
      .send({ email: 'new-user@example.test', password: 'wrong-password-123' })
    const unknownUser = await request(context.app)
      .post('/api/v1/auth/login')
      .send({ email: 'missing-user@example.test', password: 'wrong-password-123' })

    expect(wrongPassword.status).toBe(401)
    expect(unknownUser.status).toBe(401)
    expect(unknownUser.body.msg).toBe(wrongPassword.body.msg)

    const login = await request(context.app)
      .post('/api/v1/auth/login')
      .send({ email: 'new-user@example.test', password: TEST_PASSWORD })

    expect(login.status).toBe(200)
    expect(readRefreshCookie(login).length).toBeGreaterThan(0)
  })

  it('rejects unauthenticated reads of the current user', async () => {
    const response = await request(context.app).get('/api/v1/auth/me')
    expect(response.status).toBe(401)
  })

  it('requires the client header for refresh and logout', async () => {
    const login = await request(context.app)
      .post('/api/v1/auth/login')
      .send({ email: 'new-user@example.test', password: TEST_PASSWORD })
    const cookie = readRefreshCookie(login)

    const refresh = await request(context.app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', TEST_ORIGIN)

    expect(refresh.status).toBe(403)
  })

  it('rotates the refresh token and clears the cookie on logout', async () => {
    const login = await request(context.app)
      .post('/api/v1/auth/login')
      .send({ email: 'new-user@example.test', password: TEST_PASSWORD })
    const loginCookie = readRefreshCookie(login)

    const refresh = await request(context.app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', loginCookie)
      .set(credentialHeaders)

    expect(refresh.status).toBe(200)
    const rotatedCookie = readRefreshCookie(refresh)
    expect(rotatedCookie).not.toBe(loginCookie)

    const logout = await request(context.app)
      .post('/api/v1/auth/logout')
      .set('Cookie', rotatedCookie)
      .set(credentialHeaders)

    expect(logout.status).toBe(200)
    expect(hasClearedRefreshCookie(logout)).toBe(true)

    const afterLogout = await request(context.app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', rotatedCookie)
      .set(credentialHeaders)

    expect(afterLogout.status).toBe(401)
  })
})

describe('refresh token replay detection', () => {
  let context: AuthTestContext

  beforeAll(async () => {
    context = await createAuthContext(0)
  })

  afterAll(() => {
    context.cleanup()
  })

  it('revokes the whole family when a rotated token is reused outside the grace window', async () => {
    await request(context.app)
      .post('/api/v1/auth/register')
      .send({ email: 'replay-user@example.test', password: TEST_PASSWORD })

    const login = await request(context.app)
      .post('/api/v1/auth/login')
      .send({ email: 'replay-user@example.test', password: TEST_PASSWORD })
    const firstCookie = readRefreshCookie(login)

    const refresh = await request(context.app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie)
      .set(credentialHeaders)
    expect(refresh.status).toBe(200)
    const secondCookie = readRefreshCookie(refresh)

    const replay = await request(context.app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie)
      .set(credentialHeaders)
    expect(replay.status).toBe(401)

    const revoked = await request(context.app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', secondCookie)
      .set(credentialHeaders)
    expect(revoked.status).toBe(401)
  })
})
