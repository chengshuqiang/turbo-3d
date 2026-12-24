---
skill: vue3
title: customRef
category: 响应式：工具
names: [customRef]
summary: 自定义 get/set 的 ref 工厂，用于防抖、校验与读写拦截
---

# `customRef`

> 返回目录：[index.md](../index.md)

## 用途

手动实现一个 `ref` 的读取与写入逻辑，在 `get` 中决定依赖收集、在 `set` 中决定何时触发更新。
属于响应式工具 API，适合防抖输入、值格式化、读写日志等需要介入存取过程的场景。

## 何时使用 / 何时不用

- 用：搜索框输入防抖，只在下游稳定后触发更新。
- 用：写入前做校验或格式化（去空格、转数字、限长）。
- 用：需要记录某个状态的读写轨迹做调试或埋点。
- 不用：普通状态直接用 `ref`，手写 `track`/`trigger` 徒增出错概率。
- 不用：只想避免深层代理，用 `shallowRef`。

## 签名与返回值

```ts
customRef<T>(factory: (track: () => void, trigger: () => void) => {
  get: () => T;
  set: (value: T) => void;
}): Ref<T>
```

返回 `Ref<T>`；`track` 用于登记依赖，`trigger` 用于通知依赖更新。

| 参数 / 选项 | 类型                               | 说明与默认值                              |
| ----------- | ---------------------------------- | ----------------------------------------- |
| `factory`   | `(track, trigger) => { get, set }` | 工厂函数，只在创建时执行一次              |
| `track`     | `() => void`                       | 必须在 `get` 中同步调用，否则依赖收集失败 |
| `trigger`   | `() => void`                       | 值真正变化后调用，重复调用会产生多余渲染  |

## 使用规范

1. `get` 中必须先调用 `track()` 再返回当前值，漏写会导致视图永不更新。
2. 只在值确实变化后调用 `trigger()`，避免每次写入都触发一次渲染。
3. 防抖定时器要在 `onScopeDispose` 中清理，避免组件卸载后仍持有回调。
4. 泛型要显式声明，工厂内部变量类型不会自动推导到返回值。
5. SSR 中防抖定时器不会执行，`get` 必须能同步返回初始值。
6. 不要在 `set` 中抛异常代替校验，调用方无法预期，应返回错误或规范化值。

## 反例

```ts
// 错误：get 中没有调用 track，视图永远不会更新
return customRef((track, trigger) => ({
  get: () => value,
  set: (v) => {
    value = v
    trigger()
  },
}))
```

## 示例

```ts
import { customRef, onScopeDispose } from 'vue'

export function useDebouncedRef<T>(initial: T, delay = 300) {
  let value = initial
  let timer: number | undefined
  return customRef<T>((track, trigger) => ({
    get() {
      track() // 必须先登记依赖
      return value
    },
    set(next) {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        value = next
        trigger() // 稳定后再通知更新
      }, delay)
    },
  }))
}
```
