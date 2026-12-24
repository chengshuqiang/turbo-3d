---
skill: vue3
title: app.config.errorHandler
category: 全局 API
names: [app.config.errorHandler]
summary: 统一捕获渲染、生命周期与侦听器抛出的错误并集中上报
---

# `app.config.errorHandler`

> 返回目录：[index.md](../index.md)

## 用途

为整个应用提供兜底错误出口，渲染、生命周期钩子、侦听器、模板事件中的异常都会流到这里。
属于全局 API 中的应用级配置，替代 Vue 2 的同名配置，是监控上报与降级处理的统一入口。

## 何时使用 / 何时不用

- 用：接入 Sentry 或自建平台，需统一上报错误上下文。
- 用：线上兜底，把未预期异常转成可理解提示而非白屏。
- 不用：只想处理某个子树的错误，用 `onErrorCaptured` 就近捕获更精准。
- 不用：处理 Promise 未捕获拒绝，应监听 `unhandledrejection`。
- 不用：接口失败提示，交给请求层拦截器。

## 签名与返回值

```ts
app.config.errorHandler = (
  err: unknown,
  instance: ComponentPublicInstance | null,
  info: string
) => void
```

无返回值语义；错误被接住后不会再抛到控制台（生产构建下）。

| 参数 / 选项 | 类型                              | 说明与默认值                          |
| ----------- | --------------------------------- | ------------------------------------- |
| `err`       | `unknown`                         | 抛出值，使用前先做类型收窄            |
| `instance`  | `ComponentPublicInstance \| null` | 出错组件实例，可读 `$options.name`    |
| `info`      | `string`                          | 来源描述，如 `render`、`mounted hook` |
| 默认值      | `undefined`                       | 未设置时错误直接抛到控制台            |

## 使用规范

1. 必须在 `app.mount()` 之前赋值，否则挂载阶段错误捕获不到。
2. 必须真正上报，禁止写成空函数，否则线上问题完全不可见。
3. `err` 是 `unknown`，先 `instanceof Error` 再读 `message`、`stack`。
4. 处理器内部不要再抛错或触发渲染，否则递归进入自身。
5. 按 `info` 与错误类型分流可恢复与致命错误，致命错误提示刷新。
6. 上报前脱敏，不要把组件实例或用户数据整体序列化进日志。

## 反例

```ts
// 错误：吞掉所有错误，线上问题彻底不可见
app.config.errorHandler = () => {}
// 错误：在处理器内再抛错，形成递归上报
app.config.errorHandler = (err) => {
  throw err
}
```

## 示例

```ts
import { createApp } from 'vue'
import App from './App.vue'

const app = createApp(App)

app.config.errorHandler = (err, instance, info) => {
  const component = instance?.$options.name ?? 'anonymous'
  const message = err instanceof Error ? err.message : String(err)
  // 只带必要上下文，避免泄露用户数据
  reportError({ message, stack: err instanceof Error ? err.stack : '', info, component })
  showToast('页面出现异常，请刷新重试')
}

app.mount('#app')
```
