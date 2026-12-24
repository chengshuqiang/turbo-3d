---
skill: vue3
title: onScopeDispose
category: 响应式：工具
names: [onScopeDispose]
summary: 在当前副作用作用域销毁时执行清理，composable 内的通用收尾方式
---

# `onScopeDispose`

> 返回目录：[index.md](../index.md)

## 用途

注册一个回调，在当前活动作用域（组件实例或 `effectScope`）停止时执行，用于释放资源。
属于响应式工具 API，比 `onUnmounted` 更通用：composable 不必假设自己被组件调用。

## 何时使用 / 何时不用

- 用：composable 内部清理定时器、监听器、`ResizeObserver`。
- 用：`effectScope` 中批量注册清理逻辑。
- 用：库代码在非组件环境下也需要统一的销毁入口。
- 不用：只在组件内使用的逻辑，用 `onBeforeUnmount` / `onUnmounted` 更直观。
- 不用：需要访问 DOM 的清理，`onUnmounted` 时机更明确。

## 签名与返回值

```ts
onScopeDispose(fn: () => void, failSilently?: boolean): void
```

无返回值；回调按注册顺序在作用域停止时执行。

| 参数 / 选项    | 类型         | 说明与默认值                              |
| -------------- | ------------ | ----------------------------------------- |
| `fn`           | `() => void` | 清理函数，同步执行                        |
| `failSilently` | `boolean`    | 3.5+ 在无活动作用域时不告警，默认 `false` |
| 触发时机       | 作用域停止   | 组件卸载或 `scope.stop()`                 |

## 使用规范

1. 必须在活动作用域内同步调用，组件外或异步回调里调用会告警且不生效。
2. composable 中优先用它而不是 `onUnmounted`，这样在 `effectScope` 中也能工作。
3. 清理函数保持同步且轻量，不要在里面 `await` 或发起新请求。
4. 注册顺序即执行顺序，释放有依赖关系的资源时注意先后。
5. 同一个资源只注册一次，重复注册会导致重复释放或报错。
6. SSR 中服务端渲染完成后作用域可能不会按客户端方式停止，服务端资源需自行收尾。

## 反例

```ts
// 错误：在异步回调里注册，此时已不在作用域内
setTimeout(() => onScopeDispose(() => cleanup()), 0)

// 错误：重复注册同一清理函数，释放逻辑执行两次
onScopeDispose(() => observer.disconnect())
onScopeDispose(() => observer.disconnect())
```

## 示例

```ts
import { onScopeDispose, ref, watch, type Ref } from 'vue'

export function useElementSize(target: Ref<HTMLElement | null>) {
  const width = ref(0)
  const height = ref(0)
  const observer = new ResizeObserver(([entry]) => {
    width.value = entry.contentRect.width
    height.value = entry.contentRect.height
  })

  watch(target, (el) => el && observer.observe(el), { immediate: true })

  // 组件卸载或 effectScope 停止时都会执行
  onScopeDispose(() => observer.disconnect())

  return { width, height }
}
```
