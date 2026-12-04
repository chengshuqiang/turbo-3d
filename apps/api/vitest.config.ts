import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // node:sqlite 是同步原生句柄，使用独立进程池可避免 worker 线程间共享句柄
    pool: 'forks',
  },
})
