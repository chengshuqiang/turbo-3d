---
skill: vue3
title: onServerPrefetch
category: 生命周期
names: [onServerPrefetch]
summary: 服务端渲染期间预取首屏数据，需返回 Promise 才会被等待
---

# `onServerPrefetch`

> 返回目录：[index.md](../index.md)

## 用途

在服务端渲染该组件时执行异步数据预取，渲染会等待 Promise 完成后才输出 HTML。
属于只有 SSR 才会触发的生命周期钩子，用于避免首屏出现「先空后填」的闪烁。

## 何时使用 / 何时不用

- 用：首屏页面依赖接口数据，且这些数据必须出现在服务端 HTML 中。
- 用：需要 SEO 的内容型页面。
- 用：多个子组件需要在服务端并行取数。
- 不用：纯客户端应用，该钩子永远不会执行。
- 不用：与首屏无关的数据，留到客户端按需加载更快。

## 签名与返回值

```ts
onServerPrefetch(hook: () => Promise<void>): void
```

无返回值；钩子必须返回 Promise，否则渲染不会等待数据。

| 参数 / 选项 | 类型                  | 说明与默认值                   |
| ----------- | --------------------- | ------------------------------ |
| `hook`      | `() => Promise<void>` | 异步预取函数，需 `await` 请求  |
| 执行环境    | 仅服务端              | 客户端不会执行                 |
| 等待行为    | 阻塞渲染              | 全部 Promise 完成后才输出 HTML |

## 使用规范

1. 必须 `return` 或 `await` 请求，写成不返回 Promise 的同步函数会失去等待效果。
2. 严禁访问 `window`、`document`、`localStorage` 等浏览器 API。
3. 请求要设置超时与错误兜底，否则单个接口挂起会拖垮整页渲染。
4. 取到的数据要能被客户端复用，通常序列化进页面初始状态，避免二次请求。
5. 多个组件同时预取会并发执行，注意接口压力与总耗时。
6. 不要在这里写入仅在客户端有意义的状态（如 DOM 尺寸）。
7. 用户相关数据需从请求上下文获取，不能读取全局变量，否则跨请求串号。

## 反例

```ts
// 错误：没有返回 Promise，渲染不会等待，首屏仍是空数据
onServerPrefetch(() => {
  fetchDetail(id).then((d) => (detail.value = d))
})

// 错误：在服务端访问浏览器 API
onServerPrefetch(async () => {
  token.value = localStorage.getItem('token')!
})
```

## 示例

```ts
import { ref } from 'vue'

const props = defineProps<{ id: string }>()
const detail = ref<Detail | null>(null)

onServerPrefetch(async () => {
  // 必须返回 Promise，渲染会等待其完成
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    detail.value = await fetchDetail(props.id, controller.signal)
  } finally {
    clearTimeout(timer)
  }
})
```
