---
skill: vue3
title: app.use
category: 全局 API
names: [app.use]
summary: 安装插件并注入其全局能力，同一插件在应用内只生效一次
---

# `app.use`

> 返回目录：[index.md](../index.md)

## 用途

安装插件，把插件提供的组件、指令、`provide`、全局属性注册到当前应用实例上。
属于全局 API 中的应用实例方法，替代 Vue 2 的 `Vue.use`，是路由、状态库、UI 库接入的统一入口。

## 何时使用 / 何时不用

- 用：接入 Vue Router、Pinia、UI 组件库等标准插件。
- 用：团队自研插件需要统一注册指令与全局服务。
- 用：按环境决定是否安装某些插件（埋点、Mock）。
- 不用：只注册一个组件或指令，直接用 `app.component` / `app.directive`。
- 不用：只提供一份依赖，用 `app.provide`，无需包成插件。

## 签名与返回值

```ts
app.use(plugin: Plugin, ...options: any[]): this
```

返回 app 可链式调用；同一插件对象在同一 app 上重复调用不会二次执行 `install`。

| 参数 / 选项  | 类型     | 说明与默认值                                                          |
| ------------ | -------- | --------------------------------------------------------------------- |
| `plugin`     | `Plugin` | 函数 `(app, ...options) => any` 或对象 `{ install(app, ...options) }` |
| `...options` | `any[]`  | 透传给 `install` 的配置项                                             |
| 去重规则     | 内部记录 | 同一插件对象只安装一次                                                |

## 使用规范

1. 统一在入口完成安装，且必须在 `app.mount()` 之前，否则对首屏无效。
2. 有依赖关系的插件按依赖顺序安装，被依赖者先装。
3. 不要在组件内调用 `app.use`，通过 `getCurrentInstance().appContext.app` 操作属反模式。
4. 插件内部不要 `use` 自身，也不要在 `install` 里 `mount`。
5. 插件需要配置项类型时用 `declare module 'vue'` 扩展 `ComponentCustomOptions`。
6. SSR 每次请求新建 app 后都要重新安装，禁止缓存已安装的 app。

## 反例

```ts
// 错误：mount 之后才安装路由，首屏拿不到 router
const app = createApp(App)
app.mount('#app')
app.use(router)
// 错误：期望重复 use 触发多次初始化，第二次被去重
```

## 示例

```ts
import type { App, Plugin } from 'vue'
import { trackerKey } from '../keys'

export interface AnalyticsOptions {
  endpoint: string
}

export const AnalyticsPlugin: Plugin<[AnalyticsOptions]> = {
  install(app: App, options: AnalyticsOptions) {
    const track = (event: string) => send(options.endpoint, event)
    app.provide(trackerKey, track)
    app.config.globalProperties.$track = track
  },
}

// main.ts：先装插件再挂载
const app = createApp(App)
app.use(AnalyticsPlugin, { endpoint: '/api/track' })
app.use(router)
app.mount('#app')
```
