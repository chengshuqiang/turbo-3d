---
name: vueuse
title: VueUse
package: '@vueuse/core'
version: 15.x
description: VueUse 开发规范与 composable 用法：State/Elements/Browser/Sensors/Animation/Watch/Reactivity/Component/Array/Time/Utilities/Network 各分类常用组合式函数（useStorage、useElementSize、useIntersectionObserver、useEventListener、useDebounceFn、useFetch、useVirtualList、useScroll 等）的选型、返回值处理与清理规范，以及 SSR、effectScope、性能陷阱。当项目依赖 @vueuse/core、需要防抖节流/本地存储/设备能力/观察器/虚拟列表/事件监听，或不确定该用哪个 composable 时使用。
tags: [vue3, utils, composables, hooks]
docs: https://vueuse.org/functions.html
---

# VueUse 开发规范

## 适用场景

- 需要防抖节流、本地存储、剪贴板、全屏、媒体查询、元素尺寸/可见性、虚拟列表等通用能力时选型。
- 需要替代手写 `addEventListener` + `removeEventListener`、`setInterval` + `clearInterval` 的胶水代码。
- 需要处理 SSR 首屏、`effectScope` 外调用 composable、观察器未停止导致的重复触发。
- 需要判断某个能力该用 `@vueuse/core` 还是 `@vueuse/integrations`、`@vueuse/router`、`@vueuse/motion` 扩展包。
- 需要评估 `useFetch`/`useAsyncState` 是否够用，还是应该引入 TanStack Query 等请求层。

## 使用流程

1. 先确认项目安装的包与主版本（查 `package.json` 与 lock 文件），不同大版本的 API 不通用。
2. 在本 skill 的 [index.md](index.md) 按业务意图锁定条目，再打开对应的 `references/<file>.md`，不要一次性读全部。
3. 按该条目的"关键 API / 使用规范"写代码；属性名、事件名、导出名以安装版本的官方文档为准，不凭记忆补参数。
4. 完成后逐条对照本文件"自检清单"，并跑项目自身的类型检查、Lint 与构建。

## 通用规范

1. **引入方式**：只从 `@vueuse/core` 具名导入；扩展能力分别来自 `@vueuse/integrations`、`@vueuse/router`、`@vueuse/motion`，禁止从 `@vueuse/core` 猜路径导入。
2. **优先复用**：事件监听、定时器、观察器一律用 VueUse 实现（自带 `stop()`/自动清理），不要再手写 add/remove。
3. **返回值处理**：解构时必须只取需要的部分（`const { height } = useElementSize(el)`），浮层/观察器类要显式接住 `stop`/`pause`。
4. **SSR 安全**：VueUse 的 composable 大多内置 `isClient` 守卫，可以直接在 `setup` 调用，不要为了"安全"统一挪到 `onMounted`（那样会丢失自动清理与初始值）；真正禁止的是在 `setup` 顶层直接访问 `window`/`document`/`localStorage`，这类自定义逻辑要先用 `isClient` 判断或放进 `onMounted`。
5. **作用域**：在组件 `setup` 之外（工具函数、路由守卫、Pinia action）调用时必须显式 `effectScope()` 包裹并在合适时机 `stop()`。
6. **类型**：给 `useTemplateRef`/`ref` 补泛型（`useTemplateRef<HTMLElement>('wrap')`），不用 `any` 承接返回值。
7. **性能**：`useStorage` 不存大对象；`useIntersectionObserver`/`useResizeObserver` 一次即止场景触发后立即 `stop()`；高频回调必须再包一层 `useDebounceFn`。
8. **状态归属**：`createGlobalState`/`createSharedComposable` 只用于真正跨组件的单例状态，页面内状态留在组件里。
9. **边界**：需要缓存、重试、去重、分页 key 的请求不要用 `useFetch`，改 TanStack Query；需要分页列表不要用 `useAsyncState`。
10. **自检**：确认每个观察器/定时器都有停止路径，SSR 项目确认浏览器 API 都在 `onMounted` 之后。

## 组件 / API 目录

共 91 个条目，已拆分为 `references/` 下的单文件：**先读 [index.md](index.md) 选型，再按需打开对应文件**，不要一次性读取全部。

| 分类                  | 条目数 |
| --------------------- | ------ |
| State 状态            | 9      |
| Elements 元素         | 8      |
| Browser 浏览器        | 17     |
| Sensors 传感器 / 输入 | 12     |
| Animation 动画 / 定时 | 5      |
| Watch 监听            | 5      |
| Reactivity 响应式     | 7      |
| Component 组件        | 7      |
| Array 数组            | 4      |
| Time 时间             | 3      |
| Utilities 工具        | 9      |
| Network 网络          | 2      |
| 扩展包                | 3      |

完整清单与文件映射见 [index.md](index.md)。

## 代码模板

```ts
import {
  refDebounced,
  useClipboard,
  useEventListener,
  useIntersectionObserver,
  useStorage,
  useTemplateRef,
  useDebounceFn,
} from '@vueuse/core'
import { ref, watch } from 'vue'

// 1. 搜索防抖：refDebounced 只做延迟，首次请求靠 immediate
const keyword = ref('')
const debouncedKeyword = refDebounced(keyword, 300)
watch(debouncedKeyword, (kw) => api.search(kw), { immediate: true })

// 2. 设置持久化：只存小对象，大数组改 useIDBKeyval
const settings = useStorage('app-settings', { theme: 'light', dense: false })

// 3. 曝光埋点：进入视口只触发一次，必须 stop()
const banner = useTemplateRef<HTMLElement>('banner')
const { stop } = useIntersectionObserver(
  banner,
  ([entry]) => {
    if (!entry?.isIntersecting) return
    api.report('banner:view')
    stop() // 一次即止，避免持续触发
  },
  { threshold: 0.5 },
)

// 4. 剪贴板：先判断能力再暴露入口
const { copy, copied, isSupported } = useClipboard({ legacy: true })

// 5. 全局事件：组件销毁自动解绑，不要手写 add/remove
const panelOpen = ref(false)
useEventListener(window, 'keydown', (event) => {
  if (event.key === 'Escape') panelOpen.value = false // 关闭弹层走状态，不直接操作 DOM
})

// 6. 高频回调再包一层防抖，并在卸载时 cancel
const onScroll = useDebounceFn(() => api.measure(), 100)
useEventListener(window, 'scroll', onScroll, { passive: true })
// onScopeDispose(() => onScroll.cancel()); // 组件外调用时才需要显式处理
```

## 常见错误对照

| 现象                           | 根因                                                                  | 正确做法                                                                    |
| ------------------------------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 页面切换后定时器/监听仍在跑    | 在组件外调用 composable，没有自动清理                                 | 用 `effectScope()` 包裹并 `stop()`，或改用 `useEventListener`               |
| 曝光埋点重复上报几十次         | `useIntersectionObserver` 触发后没停                                  | 回调内调用返回的 `stop()`                                                   |
| SSR 报 `window is not defined` | 在 `setup` 顶层直接访问 `window`/`document`，或引入的第三方库未做守卫 | 用 `isClient` 判断或移到 `onMounted`；VueUse composable 本身已内置 SSR 守卫 |
| 搜索框首次进入不发请求         | `refDebounced` 初始值不触发                                           | 给 `watch` 加 `{ immediate: true }`                                         |
| 翻页时列表闪烁、显示旧数据     | 用 `useAsyncState` 做分页列表                                         | 改显式 loading + 递增序号丢弃过期响应                                       |
| 存了 5000 条数据后页面卡顿     | `useStorage` 同步序列化 localStorage                                  | 改 `useIDBKeyval`，或只存 id 列表                                           |
| 弹窗打开背景还能滚动           | 未锁滚动或锁了没释放                                                  | 用 `useScrollLock` 并确保关闭时释放                                         |
| 复制按钮在部分浏览器无效       | 非安全上下文，未判断 `isSupported`                                    | 读 `isSupported` 降级为选中文本提示                                         |
| 虚拟列表滚动时内容跳动         | 行高不固定或未给 `itemHeight`                                         | 固定行高或提供 `itemHeight` 函数                                            |
| 请求超时了但接口还在跑         | `promiseTimeout` 只 reject 不中断                                     | 配合 `AbortController` 一起取消请求                                         |

## 自检清单

- [ ] 事件监听统一用 `useEventListener`，没有手写 add/remove
- [ ] 所有观察器（intersection/resize/mutation）都有 `stop()` 路径
- [ ] SSR 项目确认 `setup` 顶层没有直接访问 `window`/`document`/`localStorage`（VueUse 自身已做守卫）
- [ ] `useStorage` 未存大对象，大数组已改用 `useIDBKeyval`
- [ ] 组件外调用 composable 时用 `effectScope` 管理生命周期
- [ ] 分页列表与需要缓存的请求未误用 `useAsyncState`/`useFetch`
- [ ] 解构返回值时接住了 `stop`/`pause`/`cancel` 并实际调用
- [ ] 高频回调已有防抖/节流，且能通过 `isSupported` 做能力降级
