---
skill: vue3
title: effectScope
category: 响应式：工具
names: [effectScope]
summary: 创建副作用作用域，把多个侦听器与计算属性一起停止与释放
---

# `effectScope`

> 返回目录：[index.md](../index.md)

## 用途

创建一个作用域，把在其内部创建的 `watch`、`watchEffect`、`computed` 等副作用统一收集，之后一次性停止。
属于响应式工具 API，用于在组件之外批量管理副作用，避免逐个保存停止句柄。

## 何时使用 / 何时不用

- 用：composable 在组件外创建多个侦听器，需要统一停止。
- 用：状态库或插件中管理一组长期侦听逻辑。
- 用：需要临时启用一段副作用集合，用完整体销毁。
- 不用：组件内部创建的侦听器，卸载时会自动停止。
- 不用：只有一个 `watch`，直接保存 `stop` 更简单。

## 签名与返回值

```ts
effectScope(detached?: boolean): EffectScope
scope.run<T>(fn: () => T): T | undefined
scope.stop(): void
```

返回作用域对象，含 `run`、`stop`、`active`、`on()`；`run` 原样返回回调结果。

| 参数 / 选项  | 类型         | 说明与默认值                                   |
| ------------ | ------------ | ---------------------------------------------- |
| `detached`   | `boolean`    | 为 `true` 时不挂到当前活动作用域，默认 `false` |
| `scope.run`  | `(fn) => T`  | 执行回调并收集其中创建的副作用                 |
| `scope.stop` | `() => void` | 停止全部收集到的副作用                         |

## 使用规范

1. 在组件 `setup` 中创建时默认挂到父作用域，组件卸载会自动停止；`detached: true` 则不跟随。
2. 只有 `scope.run()` 内部创建的副作用才会被收集，写在 `run` 外面无效。
3. `stop()` 之后再 `run` 不会产生任何效果，若需重启必须重新创建作用域。
4. 作用域停止后其中的 `ref` 仍可读写，只是不再触发副作用。
5. 停止前需要清理外部资源时用 `onScopeDispose` 注册，不要依赖手动顺序。
6. SSR 每个请求各自创建作用域，避免复用导致状态串号。

## 反例

```ts
// 错误：watch 创建在 run 之外，不会被作用域收集，stop 后仍在运行
const scope = effectScope()
const stop = watch(source, handler)
scope.run(() => {})
scope.stop() // stop 不会被调用
```

## 示例

```ts
import { effectScope, onScopeDispose, ref, watch } from 'vue'

export function usePolling(url: string, interval = 5000) {
  const scope = effectScope()
  const data = ref(null)

  scope.run(() => {
    const timer = window.setInterval(() => fetch(url).then((r) => (data.value = r)), interval)
    // 作用域停止时一并清理外部资源
    onScopeDispose(() => window.clearInterval(timer))
    watch(data, () => console.debug('data updated'))
  })

  return { data, stop: () => scope.stop() }
}
```
