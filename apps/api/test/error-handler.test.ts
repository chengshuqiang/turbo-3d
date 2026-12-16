import { Writable } from 'node:stream'
import express from 'express'
import pino from 'pino'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/common/api-error'
import { createErrorHandler } from '@/middleware/error-handler'
import { createRequestContext } from '@/middleware/request-context'

describe('error logging', () => {
  it('omits query parameters from error log paths', async () => {
    let output = ''
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        output += chunk.toString()
        callback()
      },
    })
    const logger = pino({ level: 'warn' }, sink)
    const app = express()

    app.use(createRequestContext())
    app.get('/failure', (_req, _res, next) => next(ApiError.notFound()))
    app.use(createErrorHandler(logger))

    await request(app).get('/failure?access_token=secret-value').expect(404)

    expect(output).toContain('"path":"/failure"')
    expect(output).toContain('"logType":"error"')
    expect(output).not.toContain('secret-value')
  })
})
