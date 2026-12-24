---
skill: vue3
title: useSSRContext
category: 组合式：组件实例
names: [useSSRContext]
summary: 在服务端 setup 中取当前请求的 SSR 上下文，用于向 HTML 模板注入数据
---

# `useSSRContext`

> 返回目录：[index.md](../index.md)

## 用途

在服务端渲染期间取得当前请求的 SSR 上下文对象，它正是 `renderToString(app, context)` 传入的 `context`。业务代码用它把首屏需要的数据、样式收集结果、外链资源清单挂到上下文上，再由服务端模板（`index.html` 模板引擎）读取并注入页面。客户端运行时返回 `undefined`。

## 何时使用 / 何时不用

- 用：SSR 首屏需要把接口数据塞进 HTML（避免客户端再请求一次）。
- 用：需要按组件收集 CSS / 资源路径，交给服务端拼 `<link>`。
- 用：编写 SSR 相关插件或库（如 head 管理、teleport 收集）。
- 不用：纯 SPA 项目，没有服务端渲染，调用它只会拿到 `undefined`。
- 不用：只想在组件间传数据，用 `provide` / `inject` 或状态库。
- 不用：数据已经由框架（Nuxt、Vite SSR 插件）提供，按框架约定取，不要重复挂载。

## 签名与返回值

```ts
useSSRContext<T = Record<string, any>>(): T | undefined
```

| 项       | 说明                                                                     |
| -------- | ------------------------------------------------------------------------ |
| 返回值   | SSR 期间返回 `context` 对象（类型可用泛型指定），客户端返回 `undefined`  |
| 调用位置 | 必须在 `setup` 同步执行阶段调用，晚于 `await` 的异步回调里调用可能拿不到 |
| 泛型参数 | 用来声明你往 context 上挂的字段结构，避免到处断言                        |

## 使用规范

1. 必须判空：`const ctx = useSSRContext()` 在客户端为 `undefined`，直接取属性会在水合时报错。
2. 只在服务端写入：用 `import.meta.env.SSR` 或 `typeof window === 'undefined'` 守卫，避免客户端覆盖已有数据。
3. 与 `onServerPrefetch` 配合：在 `onServerPrefetch` 里请求数据、写入 context，服务端模板能拿到最终值。
4. context 是每个请求独立的普通对象，不要往里塞响应式代理、函数、DOM 引用，序列化会失败或体积暴涨。
5. 命名加业务前缀（如 `ctx.__ORDER_LIST__`），避免与框架或其他库使用的键冲突。
6. 客户端必须能拿到同一份数据才能水合一致：通常由服务端把数据写入 `<script>` 全局变量，客户端再读取；两边字段名要一致。
7. 不要在 context 上挂大对象（整页列表原始响应），只挂模板真正需要的字段。

## 反例

```ts
// 错误：客户端也执行，取到 undefined 后访问属性直接抛错，水合失败
const ctx = useSSRContext<{ __DATA__: string }>()
ctx.__DATA__ = 'x'

// 错误：把响应式代理塞进 context，服务端序列化时报错
ctx.__STATE__ = reactive({ list: [] })
```

## 示例

```ts
import { onServerPrefetch, ref, useSSRContext } from 'vue'

interface SSRContext {
  __ORDER_LIST__?: Array<{ id: string; no: string }>
}

const orders = ref<Array<{ id: string; no: string }>>([])

onServerPrefetch(async () => {
  if (!import.meta.env.SSR) return // 只在服务端写入
  orders.value = await api.listOrders()

  const ctx = useSSRContext<SSRContext>()
  if (ctx) {
    // 只挂模板需要的纯数据，键名加前缀避免冲突
    ctx.__ORDER_LIST__ = orders.value.map((item) => ({ id: item.id, no: item.no }))
  }
})
```

```ts
// 服务端入口：把同一份数据交给 renderToString 的 context 与 HTML 模板
import { renderToString } from 'vue/server-renderer'

const ctx: SSRContext = {}
const html = await renderToString(app, ctx)
res.end(
  template
    .replace('<!--app-html-->', html)
    .replace('__DATA__', JSON.stringify(ctx.__ORDER_LIST__ ?? [])),
)
```
