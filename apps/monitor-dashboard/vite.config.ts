import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// apps/monitor-dashboard（监控大屏）的构建与开发服务器配置。
export default defineConfig({
  // React 18 自动 JSX runtime + Fast Refresh。
  plugins: [react()],

  resolve: {
    // 源码内统一用 `@/` 指向 src，避免深层相对路径。
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    // 与 apps/web 的 5173 区分，两个前端可同时运行。
    port: 5174,
    strictPort: false,
  },

  preview: {
    port: 4174,
  },

  build: {
    outDir: 'dist',
    // 大屏为内部运维页面，仍不输出 sourcemap 以保证产物精简。
    sourcemap: false,
    // Ant Design 与 ECharts 体积较大，拆成独立 chunk 便于缓存
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/echarts') || id.includes('node_modules/zrender')) {
            return 'echarts'
          }
          if (id.includes('node_modules/antd') || id.includes('node_modules/@ant-design')) {
            return 'antd'
          }
          if (id.includes('node_modules/react')) {
            return 'react'
          }
          return undefined
        },
      },
    },
  },
})
