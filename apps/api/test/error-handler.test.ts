import { Writable } from 'node:stream'
import express from 'express'
import pino from 'pino'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../src/common/api-error.js'
import { createErrorHandler } from '../src/middleware/error-handler.js'
import { createRequestContext } from '../src/middleware/request-context.js'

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
