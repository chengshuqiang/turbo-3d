import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// apps/frontend/web 的单元测试配置：复用 vite.config.ts 的别名与插件。
export default defineConfig({
  resolve: {
    // 测试直接引用源码时同样走 `@/` 别名（vitest 不自动继承 vite.config.ts）
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  test: {
    // 纯逻辑单测运行在 node 环境，组件渲染测试再按需切到 jsdom。
    environment: 'node',
    // 只收集 test 目录下的 *.test.ts，避免误扫构建产物。
    include: ['test/**/*.test.ts'],
    // 每个用例前恢复 mock，防止跨用例的状态污染。
    restoreMocks: true,
  },
})
