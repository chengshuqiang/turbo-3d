import { createServer } from 'node:http'
import { loadConfig, loadMonitorEnv } from '@/config'
import { createApp } from '@/app'

loadMonitorEnv()
const config = loadConfig()
const { app, storage } = createApp(config)

await storage.initialize()

const server = createServer(app)
server.listen(config.port, config.host, () => {
  // 启动地址同时写到标准输出，便于 turbo/pnpm dev 在终端直接看到监听位置。
  process.stdout.write(`Monitor API listening on http://${config.host}:${config.port}\n`)
  void storage.writeLog('app', 'info', {
    message: `Monitor API listening on ${config.host}:${config.port}`,
  })
})

async function shutdown(signal: string): Promise<void> {
  await storage.writeLog('app', 'info', { message: `Monitor API received ${signal}` })
  server.close(() => {
    void storage.close().finally(() => process.exit(0))
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
