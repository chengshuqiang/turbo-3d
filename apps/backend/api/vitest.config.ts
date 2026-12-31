import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// apps/backend/api 的单元 / 集成测试配置。
export default defineConfig({
  resolve: {
    // 测试引用源码时与 tsconfig 的 `@/*` 保持一致
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // node:sqlite 是同步原生句柄，使用独立进程池可避免 worker 线程间共享句柄
    pool: 'forks',
  },
})
