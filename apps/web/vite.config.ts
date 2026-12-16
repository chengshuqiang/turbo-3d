import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// apps/web（3D 编辑器）的构建与开发服务器配置。
export default defineConfig({
  // Vue 3 单文件组件支持。
  plugins: [vue()],

  resolve: {
    // 源码内统一用 `@/` 指向 src，避免出现 ../../.. 这类脆弱相对路径。
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    // 本地开发端口；被占用时自动顺延，方便同时启动其他 app。
    port: 5173,
    strictPort: false,
  },

  preview: {
    // 预览端口与开发端口区分，避免同时运行时冲突。
    port: 4173,
  },

  build: {
    outDir: 'dist',
    // 生产构建不暴露源码映射，减少包体积与源码泄露风险。
    sourcemap: false,
    // 把体积最大的两类运行时依赖拆成独立 chunk，避免首屏加载单个超大文件
    // 注意：Vite 8 使用 rolldown，manualChunks 只接受函数形式
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) {
            return 'three'
          }
          if (
            id.includes('node_modules/element-plus') ||
            id.includes('node_modules/@element-plus')
          ) {
            return 'element-plus'
          }
          return undefined
        },
      },
    },
  },
})
