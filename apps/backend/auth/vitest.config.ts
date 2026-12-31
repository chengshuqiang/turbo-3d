import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// apps/auth 的单元 / 集成测试配置。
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
    // 认证用例会读写独立临时目录，串行执行避免文件句柄相互影响
    pool: 'forks',
  },
})
