---
skill: vue3
title: createSSRApp
category: 全局 API
names: [createSSRApp]
summary: 创建支持服务端渲染与客户端激活的应用实例，SSR 专用
---

# `createSSRApp`

> 返回目录：[index.md](../index.md)

## 用途

创建用于服务端渲染的应用实例，客户端用它挂载时走「激活」流程而非重新创建 DOM。
属于全局 API 中的应用创建入口，接口与 `createApp` 一致，区别只在渲染模式。

## 何时使用 / 何时不用

- 用：自建 SSR 的同构项目，服务端与客户端入口都用它。
- 用：首屏需要 SEO 或更快的可交互时间。
- 用：需要 `onServerPrefetch` 做服务端数据预取的组件树。
- 不用：纯客户端 SPA，直接用 `createApp`。
- 不用：服务端产物不是 Vue 渲染出来的 HTML，激活会失败。

## 签名与返回值

```ts
createSSRApp(rootComponent: Component, rootProps?: Record<string, any> | null): App
```

返回的 `App` 与 `createApp` 一致，但 `mount` 时执行 hydration 而非重建 DOM。

| 参数 / 选项     | 类型                          | 说明与默认值                     |
| --------------- | ----------------------------- | -------------------------------- |
| `rootComponent` | `Component`                   | 根组件，服务端与客户端必须同一份 |
| `rootProps`     | `Record<string, any> \| null` | 两端需一致，默认 `null`          |
| `.mount(el)`    | `Element \| string`           | 与服务端输出的根节点对应的容器   |

## 使用规范

1. 服务端与客户端必须使用同一套组件代码，任何分支差异都会导致 hydration 不匹配。
2. 每次请求都重新 `createSSRApp` 并重新安装插件，禁止复用单例 app。
3. 渲染期禁用 `Math.random()`、`Date.now()`、`window`，唯一 id 用 `useId()`。
4. 浏览器 API 只能在 `onMounted` 之后访问，`setup` 与渲染阶段要两端可执行。
5. 数据预取放 `onServerPrefetch`，客户端复用同一份数据，避免二次请求闪烁。
6. 服务端把状态序列化到页面，客户端启动时先恢复再激活。

## 反例

```ts
// 错误：服务端用 createApp、客户端用 createSSRApp，DOM 结构对不上
const app = createApp(App)

// 错误：渲染期读取浏览器专属值，服务端输出与客户端不一致
const isMobile = window.innerWidth < 768
```

## 示例

```ts
// entry-client.ts
import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { initialStateKey } from './keys'

const app = createSSRApp(App)
app.use(createPinia())

// 恢复服务端序列化的初始状态后再激活，保证首屏一致
const state = window.__INITIAL_STATE__
if (state) app.provide(initialStateKey, state)
app.mount('#app')

// entry-server.ts：每次请求新建实例，避免状态串号
const serverApp = createSSRApp(App)
const html = await renderToString(serverApp)
```
