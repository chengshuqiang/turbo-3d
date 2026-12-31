import assert from 'node:assert/strict'
import { generateKeyPairSync, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import request from 'supertest'
import { createTokenSigner } from '@3d-studio/auth-jwt'
import { createApp } from '@/app'
import type { MonitorEvent } from '@/types/index'
import { MonitorStorage } from '@/storage'

const fixtures: Array<{ root: string; storage: MonitorStorage }> = []
const QUERY_TOKEN = 'monitor-query-secret-0123456789-abcdef'

after(async () => {
  await Promise.all(
    fixtures.map(async ({ root, storage }) => {
      await storage.close()
      await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
    }),
  )
})

async function fixture(
  options: {
    rateMaxRequests?: number
    maxDailyDataBytes?: number
    queryToken?: string
    jwksUrl?: string
  } = {},
) {
  const root = await mkdtemp(path.join(os.tmpdir(), `monitor-test-${randomUUID()}-`))
  const { app, storage } = createApp({
    queryToken: options.queryToken ?? QUERY_TOKEN,
    jwt: {
      issuer: '3d-studio-auth',
      audience: '3d-studio-monitor-api',
      jwksUrl: options.jwksUrl,
    },
    rateWindowMs: 60_000,
    rateMaxRequests: options.rateMaxRequests ?? 120,
    dataDir: path.join(root, 'data'),
    logDir: path.join(root, 'logs'),
    dataRetentionDays: 30,
    logRetentionDays: 14,
    corsOrigins: ['http://localhost:5173'],
    logLevel: 'info',
    maxLogFileBytes: 1_048_576,
    maxRequestBytes: 128 * 1024,
    maxDailyDataBytes: options.maxDailyDataBytes ?? 50 * 1024 * 1024,
  })
  await storage.initialize()
  fixtures.push({ root, storage })
  return { app, storage, root }
}

function event(overrides: Partial<MonitorEvent> = {}): MonitorEvent {
  return {
    id: randomUUID(),
    category: 'page',
    source: 'frontend',
    app: 'editor',
    environment: 'test',
    timestamp: new Date().toISOString(),
    page: { title: 'Workspace', path: '/workspace', routeName: 'workspace' },
    ...overrides,
  }
}

test('health endpoint is public and healthy', async () => {
  const { app } = await fixture()
  const response = await request(app).get('/api/v1/health').expect(200)
  assert.equal(response.body.data.status, 'ok')
  assert.equal(typeof response.body.data.timestamp, 'string')
  assert.match(response.headers['x-request-id'] ?? '', /^[0-9a-f-]{36}$/)
})

test('strict validation rejects unknown and privacy-sensitive fields without persisting them', async () => {
  const { app, root } = await fixture()
  await request(app)
    .post('/api/v1/events')
    .send({ events: [{ ...event(), userId: 'private-user' }] })
    .expect(400)
  await request(app)
    .post('/api/v1/events')
    .send({
      events: [
        event({ custom: { name: 'interaction', properties: { session_id: 'private-session' } } }),
      ],
    })
    .expect(400)
  await request(app)
    .post('/api/v1/events')
    .send({ events: [event({ error: { name: 'Error', message: 'Bearer credential-value' } })] })
    .expect(400)
  assert.deepEqual(await readdir(path.join(root, 'data')), [])
})

test('accepts device fingerprint and records it in events and access logs', async () => {
  const { app, root } = await fixture()
  const device = {
    fingerprint: '0123456789abcdef',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    platform: 'Win32',
    language: 'zh-CN',
    timezone: 'Asia/Shanghai',
    screen: '1920x1080',
    viewport: '1280x720',
    devicePixelRatio: 2,
    colorDepth: 24,
    hardwareConcurrency: 8,
    touch: false,
  }
  await request(app)
    .post('/api/v1/events')
    .send({ events: [event({ errorId: 'fedcba9876543210', device })] })
    .expect(202, { data: { accepted: 1 }, msg: '操作成功', code: 200 })

  const day = new Date().toISOString().slice(0, 10)
  const data = await readFile(path.join(root, 'data', day, 'events.jsonl'), 'utf8')
  assert.equal(data.includes('0123456789abcdef'), true)
  assert.equal(data.includes('fedcba9876543210'), true)
  // 访问日志在响应 finish 事件里同步记录，稍等片刻再读文件避免与 pino 写入竞争。
  await new Promise((resolve) => setTimeout(resolve, 50))
  const logs = await readAllFiles(path.join(root, 'logs'))
  assert.equal(logs.includes('0123456789abcdef'), true)
})

test('rejects malformed device fingerprints, unknown device fields, and out-of-range signals', async () => {
  const { app } = await fixture()
  await request(app)
    .post('/api/v1/events')
    .send({ events: [event({ device: { fingerprint: 'not-a-fingerprint', touch: false } })] })
    .expect(400)
  await request(app)
    .post('/api/v1/events')
    .send({
      events: [
        {
          ...event(),
          device: { fingerprint: '0123456789abcdef', touch: false, canvas: 'raw-canvas' },
        },
      ],
    })
    .expect(400)
  await request(app)
    .post('/api/v1/events')
    .send({
      events: [
        event({ device: { fingerprint: '0123456789abcdef', touch: false, devicePixelRatio: 99 } }),
      ],
    })
    .expect(400)
  await request(app)
    .post('/api/v1/events')
    .send({ events: [event({ errorId: 'not-an-error-id' })] })
    .expect(400)
})

test('ingestion is browser-safe while event queries require an independent bearer token', async () => {
  const { app, root } = await fixture()
  await request(app)
    .post('/api/v1/events')
    .send({ events: [event(), event({ category: 'route', app: 'preview' })] })
    .expect(202, { data: { accepted: 2 }, msg: '操作成功', code: 200 })
  const day = new Date().toISOString().slice(0, 10)
  const unauthorized = await request(app)
    .get(`/api/v1/events?from=${day}&to=${day}`)
    .set('Authorization', 'Bearer unrelated-secret')
    .expect(401)
  assert.equal(unauthorized.body.code, 401)
  assert.equal(unauthorized.body.msg, 'Query bearer token required or invalid')
  const result = await request(app)
    .get(`/api/v1/events?from=${day}&to=${day}&category=page&app=editor`)
    .set('Authorization', `Bearer ${QUERY_TOKEN}`)
    .expect(200)
  assert.equal(result.body.data.events.length, 1)
  assert.equal(result.body.data.events[0].app, 'editor')
  assert.equal(result.body.data.events[0].receivedAt, undefined)
  const data = await readFile(path.join(root, 'data', day, 'events.jsonl'), 'utf8')
  assert.equal(data.split('\n').filter(Boolean).length, 2)
  assert.equal(data.includes(QUERY_TOKEN), false)
  const logContents = await readAllFiles(path.join(root, 'logs'))
  assert.equal(logContents.includes(QUERY_TOKEN), false)
})

test('accepts appId and page session lifecycle fields', async () => {
  const { app } = await fixture()
  const enteredAt = new Date(Date.now() - 5_000).toISOString()
  const payload = event({
    appId: 'editor-prod',
    page: {
      title: 'Workspace',
      path: '/workspace',
      routeName: 'workspace',
      name: 'workspace',
      enteredAt,
      leftAt: new Date().toISOString(),
      refreshAt: new Date().toISOString(),
      refreshCount: 3,
    },
    durationMs: 5_000,
  })
  await request(app)
    .post('/api/v1/events')
    .send({ events: [payload] })
    .expect(202, { data: { accepted: 1 }, msg: '操作成功', code: 200 })

  const day = new Date().toISOString().slice(0, 10)
  const result = await request(app)
    .get(`/api/v1/events?from=${day}&to=${day}`)
    .set('Authorization', `Bearer ${QUERY_TOKEN}`)
    .expect(200)
  assert.equal(result.body.data.events[0].appId, 'editor-prod')
  assert.equal(result.body.data.events[0].page.name, 'workspace')
  assert.equal(result.body.data.events[0].page.refreshCount, 3)
  assert.equal(result.body.data.events[0].page.enteredAt, enteredAt)

  await request(app)
    .post('/api/v1/events')
    .send({ events: [event({ page: { path: '/workspace', enteredAt: 'yesterday' } })] })
    .expect(400)
})

test('query rejects invalid and overlong date ranges and enforces bounded requests', async () => {
  const { app } = await fixture({ rateMaxRequests: 20 })
  await request(app)
    .get('/api/v1/events?from=2026-99-99&to=2026-99-99')
    .set('Authorization', `Bearer ${QUERY_TOKEN}`)
    .expect(400)
  await request(app)
    .get('/api/v1/events?from=2026-01-01&to=2026-02-01')
    .set('Authorization', `Bearer ${QUERY_TOKEN}`)
    .expect(400)
  await request(app).post('/api/v1/events').send({ events: [] }).expect(400)
})

test('structured logs are separated by type and date and rotate by size', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), `monitor-log-test-${randomUUID()}-`))
  const date = new Date().toISOString().slice(0, 10)
  const storage = new MonitorStorage({
    dataDir: path.join(root, 'data'),
    logDir: path.join(root, 'logs'),
    dataRetentionDays: 30,
    logRetentionDays: 14,
    logLevel: 'info',
    maxLogFileBytes: 2048,
    maxDailyDataBytes: 1024 * 1024,
  })
  try {
    await storage.initialize()
    await storage.writeLog('access', 'info', {
      requestId: 'req-1',
      method: 'GET',
      route: '/health',
      statusCode: 200,
      durationMs: 1,
      message: 'health',
    })
    await storage.writeLog('error', 'error', { requestId: 'req-2', message: 'x'.repeat(1000) })
    await storage.writeLog('access', 'info', { requestId: 'req-3', message: 'y'.repeat(1000) })

    const accessFiles = (await readdir(path.join(root, 'logs', 'access'))).sort()
    const errorFiles = await readdir(path.join(root, 'logs', 'error'))
    assert.ok(accessFiles.every((name) => /^\d{4}-\d{2}-\d{2}-\d{3}\.jsonl$/.test(name)))
    assert.ok(accessFiles.some((name) => name.startsWith(date)))
    assert.ok(accessFiles.length >= 2, 'oversized access log should rotate')
    assert.ok(errorFiles.every((name) => name.startsWith(date)))

    const content = await readFile(path.join(root, 'logs', 'access', accessFiles[0]!), 'utf8')
    assert.match(content, /"type":"access"/)
    assert.match(content, /"requestId":"req-1"/)
  } finally {
    await storage.close()
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
  }
})

test('retention cleanup removes expired receive-date partitions', async () => {
  const { storage, root } = await fixture()
  const oldDate = new Date(Date.UTC(2024, 0, 1))
  await storage.appendEvents([event()], oldDate)
  assert.equal(
    await readFile(path.join(root, 'data', '2024-01-01', 'events.jsonl'), 'utf8').then(Boolean),
    true,
  )
  await storage.cleanup(new Date(Date.UTC(2024, 1, 15)))
  await assert.rejects(readFile(path.join(root, 'data', '2024-01-01', 'events.jsonl')), {
    code: 'ENOENT',
  })
})

test('CORS permits only configured browser origins', async () => {
  const { app } = await fixture()
  const allowed = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'http://localhost:5173')
    .expect(200)
  assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173')
  const preflight = await request(app)
    .options('/api/v1/events')
    .set('Origin', 'http://localhost:5173')
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type')
    .expect(204)
  assert.equal(preflight.headers['access-control-allow-origin'], 'http://localhost:5173')
  assert.equal(preflight.headers['access-control-allow-credentials'], 'true')
  const denied = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'https://untrusted.example')
    .expect(200)
  assert.equal(denied.headers['access-control-allow-origin'], undefined)
})

test('daily storage cap rejects batches without persisting partial data', async () => {
  const { app, root } = await fixture({ maxDailyDataBytes: 1 })
  const response = await request(app)
    .post('/api/v1/events')
    .send({ events: [event()] })
    .expect(507)
  assert.equal(response.body.code, 507)
  assert.equal(response.body.msg, 'Daily event storage limit reached')
  const day = new Date().toISOString().slice(0, 10)
  await assert.rejects(readFile(path.join(root, 'data', day, 'events.jsonl')), { code: 'ENOENT' })
})

test('OpenAPI endpoint reflects strict event schemas and implemented paths', async () => {
  const { app } = await fixture()
  const response = await request(app).get('/openapi.json').expect(200)
  assert.equal(response.body.paths['/api/v1/events'].post.operationId, 'ingestEvents')
  assert.equal(response.body.paths['/api/v1/aggregate'].get.operationId, 'aggregateEvents')
  assert.equal(response.body.components.schemas.MonitorEvent.additionalProperties, false)
})

test('accepts full page urls with query and hash while rejecting non-http urls', async () => {
  const { app, root } = await fixture()
  await request(app)
    .post('/api/v1/events')
    .send({
      events: [
        event({
          page: {
            title: 'Workspace',
            path: '/workspace',
            url: 'https://app.example/workspace?tab=files&token=[redacted]#top',
          },
        }),
      ],
    })
    .expect(202, { data: { accepted: 1 }, msg: '操作成功', code: 200 })
  await request(app)
    .post('/api/v1/events')
    .send({ events: [event({ page: { path: '/workspace', url: 'javascript:alert(1)' } })] })
    .expect(400)

  const day = new Date().toISOString().slice(0, 10)
  const data = await readFile(path.join(root, 'data', day, 'events.jsonl'), 'utf8')
  assert.equal(data.includes('?tab=files'), true)
  assert.equal(data.includes('#top'), true)
})

test('aggregates server-side and separates frontend from backend sources', async () => {
  const { app } = await fixture()
  const day = new Date().toISOString().slice(0, 10)
  await request(app)
    .post('/api/v1/events')
    .send({
      events: [
        event({
          category: 'js-error',
          error: {
            name: 'TypeError',
            message: 'boom',
            stack: 'TypeError: boom\n    at Foo (app.js:1:1)',
          },
          device: { fingerprint: '0123456789abcdef', touch: false, platform: 'Win32' },
        }),
        event({ category: 'custom', source: 'backend' }),
        event({
          category: 'api',
          durationMs: 1500,
          statusCode: 200,
          success: true,
          page: { name: '/api/v1/projects', path: '/api/v1/projects' },
        }),
      ],
    })
    .expect(202, { data: { accepted: 3 }, msg: '操作成功', code: 200 })

  const result = await request(app)
    .get(`/api/v1/aggregate?from=${day}&to=${day}&bucket=day`)
    .set('Authorization', `Bearer ${QUERY_TOKEN}`)
    .expect(200)
  assert.equal(result.body.data.totalEvents, 3)
  assert.equal(result.body.data.byErrorName[0].name, 'TypeError')
  assert.equal(
    result.body.data.bySource.find((item: { name: string }) => item.name === 'backend')?.count,
    1,
  )
  assert.equal(result.body.data.byDevice[0].name, 'Win32')
  assert.equal(result.body.data.bySlowApi[0].name, '/api/v1/projects')
  assert.equal(result.body.data.trend.length, 1)
  assert.equal(result.body.data.trend[0].errors, 1)

  const backendOnly = await request(app)
    .get(`/api/v1/aggregate?from=${day}&to=${day}&source=backend`)
    .set('Authorization', `Bearer ${QUERY_TOKEN}`)
    .expect(200)
  assert.equal(backendOnly.body.data.totalEvents, 1)
})

async function readAllFiles(directory: string): Promise<string> {
  let content = ''
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name)
    content += entry.isDirectory() ? await readAllFiles(target) : await readFile(target, 'utf8')
  }
  return content
}

test('accepts access JWT from the auth service for read queries', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  })
  const signer = await createTokenSigner({
    issuer: '3d-studio-auth',
    audiences: ['3d-studio-monitor-api'],
    kid: 'test-key',
    privateKeyPem: privateKey,
    publicKeyPem: publicKey,
    accessTtlSeconds: 1800,
    refreshTtlSeconds: 604800,
  })

  const jwks = signer.getJwks()
  const jwksServer = createServer((_request, response) => {
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify(jwks))
  })
  await new Promise<void>((resolve) => jwksServer.listen(0, '127.0.0.1', resolve))
  const { port } = jwksServer.address() as AddressInfo

  try {
    const { app } = await fixture({
      queryToken: '',
      jwksUrl: `http://127.0.0.1:${port}/jwks.json`,
    })
    const signed = await signer.signAccessToken({
      userId: randomUUID(),
      email: 'viewer@example.test',
    })
    const day = new Date().toISOString().slice(0, 10)

    await request(app)
      .get(`/api/v1/events?from=${day}&to=${day}`)
      .set('Authorization', `Bearer ${signed.token}`)
      .expect(200)

    await request(app)
      .get(`/api/v1/events?from=${day}&to=${day}`)
      .set('Authorization', 'Bearer expired-or-forged-token')
      .expect(401)
  } finally {
    await new Promise<void>((resolve, reject) =>
      jwksServer.close((error) => (error ? reject(error) : resolve())),
    )
  }
})
