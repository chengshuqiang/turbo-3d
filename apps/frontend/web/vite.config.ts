import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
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

// 拆包规则：node_modules 里的重依赖继续按目录细分，保证单 chunk 低于上限。
const THREE_ADDONS_RE = /node_modules[\\/]three[\\/]examples[\\/]/
const THREE_SRC_RE = /node_modules[\\/]three[\\/]src[\\/]/
const ELEMENT_COMPONENT_RE = /node_modules[\\/]element-plus[\\/]es[\\/]components[\\/]([^\\/]+)/
const ELEMENT_PLUS_RE = /node_modules[\\/](?:element-plus|@element-plus)[\\/]/
const VUE_VENDOR_RE = /node_modules[\\/](?:@vue[\\/][^\\/]+|pinia|vue)[\\/]/

/** Element Plus 为全量引入，按组件目录拆成多个小 chunk。 */
function resolveElementPlusChunkName(id: string): string | null {
  const component = ELEMENT_COMPONENT_RE.exec(id)
  return component?.[1] ? `element-plus-${component[1]}` : 'element-plus-core'
}

/** 其余第三方依赖统一进 vendor chunk。 */
function resolveVendorChunkName(id: string): string | null {
  return id.includes('node_modules') ? 'vendor' : null
}

// apps/frontend/web（3D 编辑器）的构建与开发服务器配置。
export default defineConfig({
  // Vue 3 单文件组件支持。
  plugins: [vue()],

  resolve: {
    alias: [
      // 源码内统一用 `@/` 指向 src，避免出现 ../../.. 这类脆弱相对路径。
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      // 仅重写裸包名 `three`（不影响 three/examples/* 子路径）：
      // 预构建产物是单个大文件、无法拆包，指向官方 ESM 源码后可模块级 tree-shake 与拆包。
      { find: /^three$/, replacement: 'three/src/Three.js' },
    ],
  },

  server: {
    // 本地开发端口；被占用时自动顺延，方便同时启动其他 app。
    port: 5173,
    strictPort: false,
    // 前端只使用相对路径（/api/v1/...）：由开发服务器按前缀转发到各后端，
    // 业务代码不再拼接绝对地址，也不再依赖跨源白名单。
    proxy: {
      // 认证服务必须排在业务 API 之前，避免 /api/v1 规则把 /api/v1/auth 吞掉。
      '/api/v1/auth': {
        target: 'http://127.0.0.1:4020',
      },
      '/api/v1': {
        target: 'http://127.0.0.1:4000',
      },
    },
  },

  preview: {
    // 预览端口与开发端口区分，避免同时运行时冲突。
    port: 4173,
  },

  build: {
    outDir: 'dist',
    // 生产构建不暴露源码映射，减少包体积与源码泄露风险。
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
            { name: 'three-addons', test: THREE_ADDONS_RE },
            { name: 'three-core', test: THREE_SRC_RE },
            { name: resolveElementPlusChunkName, test: ELEMENT_PLUS_RE },
            { name: 'vue-vendor', test: VUE_VENDOR_RE },
            { name: resolveVendorChunkName, test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
})
