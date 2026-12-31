import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 单个 chunk 的体积上限（KB）：项目要求所有产物 chunk 都低于该值。
const CHUNK_SIZE_WARNING_KB = 600

// 产物资源按类型分目录，便于静态托管时分别设置缓存与压缩策略。
const ASSET_DIRS = {
  js: 'assets/js',
  css: 'assets/css',
  image: 'assets/images',
  font: 'assets/fonts',
  media: 'assets/media',
} as const

// 图片与字体后缀判定，命中后归入对应目录。
const IMAGE_ASSET_RE = /\.(avif|gif|ico|jpe?g|png|svg|webp)$/i
const FONT_ASSET_RE = /\.(eot|otf|ttf|woff2?)$/i

/** 按扩展名把资源文件分派到对应目录。 */
function resolveAssetDir(fileName: string): string {
  if (IMAGE_ASSET_RE.test(fileName)) {
    return ASSET_DIRS.image
  }
  if (FONT_ASSET_RE.test(fileName)) {
    return ASSET_DIRS.font
  }
  if (fileName.endsWith('.css')) {
    return ASSET_DIRS.css
  }
  return ASSET_DIRS.media
}

// 拆包规则：Ant Design 与 ECharts 体积大，按组件 / 子包继续细分。
const ANTD_COMPONENT_RE = /node_modules[\\/]antd[\\/]es[\\/]([^\\/]+)/
const ANTD_RE = /node_modules[\\/](?:antd|@ant-design)[\\/]/
const ANTD_RC_RE = /node_modules[\\/]rc-[^\\/]+[\\/]/
const ECHARTS_RE = /node_modules[\\/](?:echarts|zrender)[\\/]/
const REACT_RE = /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/

/** Ant Design 按组件目录拆成多个小 chunk，下划线开头的内部工具单独成块。 */
function resolveAntdChunkName(id: string): string | null {
  const component = ANTD_COMPONENT_RE.exec(id)
  if (!component?.[1]) {
    return 'antd-core'
  }
  return component[1].startsWith('_') ? 'antd-shared' : `antd-${component[1]}`
}

/** 其余第三方依赖统一进 vendor chunk。 */
function resolveVendorChunkName(id: string): string | null {
  return id.includes('node_modules') ? 'vendor' : null
}

// apps/frontend/monitor-dashboard（监控大屏）的构建与开发服务器配置。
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
    // 与 apps/frontend/web 的 5173 区分，两个前端可同时运行。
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
    // 超过 600 KB 的 chunk 视为不合规，构建日志会给出警告。
    chunkSizeWarningLimit: CHUNK_SIZE_WARNING_KB,
    rollupOptions: {
      output: {
        // JS 产物统一放 assets/js，入口与按需加载的 chunk 使用同一目录。
        entryFileNames: `${ASSET_DIRS.js}/[name]-[hash].js`,
        chunkFileNames: `${ASSET_DIRS.js}/[name]-[hash].js`,
        // CSS / 图片 / 字体等静态资源按类型分目录。
        assetFileNames: (assetInfo: { name?: string; names?: string[] }) => {
          const fileName = assetInfo.names?.[0] ?? assetInfo.name ?? ''
          return `${resolveAssetDir(fileName)}/[name]-[hash][extname]`
        },
        // rolldown 的分组配置：按组顺序匹配，命中即进入对应 chunk。
        codeSplitting: {
          groups: [
            { name: resolveAntdChunkName, test: ANTD_RE },
            { name: 'antd-rc', test: ANTD_RC_RE },
            { name: 'echarts', test: ECHARTS_RE },
            { name: 'react-vendor', test: REACT_RE },
            { name: resolveVendorChunkName, test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
})
