---
skill: vue3
title: onErrorCaptured
category: 生命周期
names: [onErrorCaptured]
summary: 捕获后代组件抛出的错误，返回 false 阻止继续向上冒泡
---

# `onErrorCaptured`

> 返回目录：[index.md](../index.md)

## 用途

捕获当前组件所有后代在渲染、生命周期、侦听器与事件处理中抛出的错误，并决定是否继续上报。
属于生命周期钩子，用于局部错误边界，避免一个区块出错导致整页白屏。

## 何时使用 / 何时不用

- 用：页面某个区块需要局部降级（图表挂了不影响表单）。
- 用：`Suspense` 内异步组件失败时展示错误态。
- 用：需要给错误补充业务上下文再上报。
- 不用：全局兜底与上报，用 `app.config.errorHandler`。
- 不用：处理接口业务错误码，应在请求层处理。

## 签名与返回值

```ts
onErrorCaptured(hook: (err: unknown, instance: ComponentPublicInstance | null, info: string) => boolean | void): void
```

返回 `false` 会阻止错误继续向上传播（不再触发上层捕获与全局处理器）。

| 参数 / 选项 | 类型                              | 说明与默认值                          |
| ----------- | --------------------------------- | ------------------------------------- |
| `err`       | `unknown`                         | 错误对象，使用前先收窄类型            |
| `instance`  | `ComponentPublicInstance \| null` | 出错组件实例                          |
| `info`      | `string`                          | 来源描述，如 `render`、`mounted hook` |
| 返回值      | `boolean \| void`                 | 返回 `false` 阻止冒泡                 |

## 使用规范

1. 它只捕获后代组件的错误，自身 `setup` 抛出的错误捕获不到。
2. 返回 `false` 会阻断全局上报，若仍需上报必须在本钩子内自行上报。
3. 不要在钩子里再次抛错，会打断错误传播链并产生难排查的堆栈。
4. 错误态用 `ref` 标记并在模板中降级渲染，不要依赖 DOM 是否还在。
5. 同一错误可能被多层捕获，注意去重上报，避免日志膨胀。
6. 钩子在 `setup` 同步阶段注册，异步注册可能错过早期错误。

## 反例

```ts
// 错误：返回 false 却不做任何上报，错误彻底消失
onErrorCaptured(() => false)

// 错误：在钩子里重新抛出，破坏原有错误链
onErrorCaptured((err) => {
  throw err
})
```

## 示例

```ts
import { onErrorCaptured, ref } from 'vue'

const failed = ref(false)
const message = ref('')

onErrorCaptured((err, instance, info) => {
  failed.value = true
  message.value = err instanceof Error ? err.message : '未知错误'
  // 自己做上报，因为返回 false 会阻断全局处理器
  reportError({ err, info, component: instance?.$options.name })
  return false
})
```
