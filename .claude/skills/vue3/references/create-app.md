---
skill: vue3
title: createApp
category: 全局 API
names: [createApp]
summary: 创建独立的 Vue 应用实例，安装插件后挂载到指定 DOM 容器
---

# `createApp`

> 返回目录：[index.md](../index.md)

## 用途

根据根组件创建一个全新的应用实例，插件安装、全局注册与挂载都发生在该实例上。
属于全局 API 中的应用创建入口，替代 Vue 2 的 `new Vue()`，每个实例拥有独立组件树与配置。

## 何时使用 / 何时不用

- 用：SPA 入口创建应用并挂载到 `#app`。
- 用：同一页面挂载多个互不干扰的 Vue 应用（微前端子应用、独立小部件）。
- 用：挂载前集中安装路由、状态库、UI 库。
- 不用：SSR 或同构项目，改用 `createSSRApp` 以支持激活。
- 不用：只想渲染一段静态 HTML，用模板或 `v-html` 更轻。

## 签名与返回值

```ts
createApp(rootComponent: Component, rootProps?: Record<string, any> | null): App
```

返回 `App` 实例，具备 `.use()`、`.component()`、`.directive()`、`.provide()`、`.mount()`、`.unmount()`。

| 参数 / 选项     | 类型                          | 说明与默认值                       |
| --------------- | ----------------------------- | ---------------------------------- |
| `rootComponent` | `Component`                   | 根组件定义，必填                   |
| `rootProps`     | `Record<string, any> \| null` | 传给根组件的 props，默认 `null`    |
| `.mount(el)`    | `Element \| string`           | 容器选择器或元素，容器内容会被替换 |
| `.unmount()`    | `() => void`                  | 卸载应用并触发全部卸载钩子         |

## 使用规范

1. 先完成所有 `use`、`component`、`directive`、`provide` 配置，最后一步再 `mount`。
2. 不要创建模块级共享的 app，多次调用 `createApp` 才能保证实例互不污染。
3. `mount` 的容器元素会被整体替换，不要依赖容器内的服务端注入内容。
4. 同一元素重复 `mount` 会覆盖前一个应用，切换前先 `unmount` 释放副作用。
5. SSR 项目禁止用 `createApp` 做服务端渲染，否则客户端无法激活。
6. 微前端场景每个子应用独立建实例，卸载时必须调用 `unmount`。

## 反例

```ts
// 错误：先挂载再安装插件，首屏组件拿不到路由与全局组件
const app = createApp(App)
app.mount('#app')
app.use(router)
// 错误：模块级导出 app，多个子应用共享同一实例
export const app = createApp(App)
```

## 示例

```ts
// main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

const app = createApp(App, { version: '1.0.0' })

// 先完成全部安装，最后再挂载
app.use(createPinia())
app.use(router)

const vm = app.mount('#app')

// 需要时可主动卸载，释放监听与定时器
window.addEventListener('beforeunload', () => app.unmount())
```
