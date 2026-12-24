---
skill: vue3
title: app.runWithContext
category: 全局 API
names: [app.runWithContext]
summary: 在组件外以应用上下文执行回调，使 inject 能取到应用级依赖
---

# `app.runWithContext`

> 返回目录：[index.md](../index.md)

## 用途

在组件 `setup` 之外执行回调，并把当前应用上下文设为活动上下文，让内部的 `inject` 正常工作。
属于全局 API，Vue 3.3+ 新增，用于 store、路由守卫、插件工厂这类拿不到组件实例的场景。

## 何时使用 / 何时不用

- 用：Pinia store 中需要 `inject` 应用级提供的服务。
- 用：路由守卫、工具函数里读取 `app.provide` 注入的依赖。
- 用：插件内部工厂函数需要临时进入应用上下文创建实例。
- 不用：组件内部读取依赖，直接在 `setup` 中 `inject` 即可。
- 不用：只是要拿 app 实例，直接传参或 `getCurrentInstance()` 更直接。

## 签名与返回值

```ts
app.runWithContext<T>(fn: () => T): T
```

同步执行 `fn` 并原样返回其结果；`fn` 抛出的异常会继续向外抛出。

| 参数 / 选项 | 类型      | 说明与默认值                 |
| ----------- | --------- | ---------------------------- |
| `fn`        | `() => T` | 在应用上下文中执行的同步回调 |
| 返回值      | `T`       | 回调的返回值，无额外包装     |
| 版本要求    | Vue 3.3+  | 低版本不存在，以安装版本为准 |

## 使用规范

1. 只有回调内的 `inject` 才能命中 `app.provide`，组件内 `provide` 的依赖仍取不到。
2. 只在组件树之外使用，组件内部再包一层会掩盖依赖来源。
3. 依赖未命中时仍要给默认值或显式抛错，不要静默返回 `undefined`。
4. `await` 之后已离开上下文，需要在 `await` 前取好依赖再使用。
5. 确保 app 已创建完成，`createApp` 之前调用拿不到上下文。
6. 需要在回调内注册副作用时配合 `effectScope` 管理停止与清理。

## 反例

```ts
// 错误：模块顶层直接 inject，没有活动上下文，返回 undefined
export const api = inject(apiKey)

// 错误：await 之后才 inject，上下文已失效
await app.runWithContext(async () => {
  await loadConfig()
  return inject(configKey)
})
```

## 示例

```ts
import { inject, type App } from 'vue'
import { loggerKey, type Logger } from '../keys'

const fallbackLogger: Logger = { info: () => {} }

// 在应用上下文中安全地取应用级依赖
export function getLogger(app: App): Logger {
  const logger = app.runWithContext(() => inject(loggerKey, null))
  return logger ?? fallbackLogger
}

export function initLogger(app: App) {
  const logger = getLogger(app) // 先取依赖，再进入异步流程
  logger.info('app ready')
}
```
