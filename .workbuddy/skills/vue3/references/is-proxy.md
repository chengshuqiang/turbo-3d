---
skill: vue3
title: isProxy
category: 响应式：工具
names: [isProxy]
summary: 判断值是否已被 reactive 或 readonly 包装为代理
---

# `isProxy`

> 返回目录：[index.md](../index.md)

## 用途

检测一个值是否为 `reactive`、`readonly`、`shallowReactive`、`shallowReadonly` 产生的代理对象。
属于响应式工具 API，用于避免对已是代理的对象重复包装，或判断入参是否需要转换。

## 何时使用 / 何时不用

- 用：工具函数需要避免对已是代理的对象再次 `reactive`。
- 用：调试时确认某个对象是否已进入响应式系统。
- 用：封装库时需要区分「原始对象」与「代理对象」以决定是否 `markRaw`。
- 不用：需要区分响应式与只读，用 `isReactive` / `isReadonly`。
- 不用：业务逻辑里按响应式与否改变行为，说明设计有问题，应统一数据形态。

## 签名与返回值

```ts
isProxy(value: unknown): boolean
```

代理对象返回 `true`，普通对象、`ref`、原始值返回 `false`。

| 参数 / 选项 | 类型      | 说明与默认值                     |
| ----------- | --------- | -------------------------------- |
| `value`     | `unknown` | 任意值，不会抛错                 |
| 返回值      | `boolean` | 四种代理包装均返回 `true`        |
| `ref`       | —         | `ref` 本身不是代理，返回 `false` |

## 使用规范

1. 只是判断「是否为代理」，不能区分深层与浅层，需要时配合 `isReactive`、`isReadonly`。
2. `ref` 对象不算代理，判断 ref 用 `isRef`，不要把两者混用。
3. 不要用它决定业务分支，同一数据在开发期与生产期的包装可能不同。
4. 需要长期跳过代理时应直接用 `markRaw` 标记，而不是运行时反复判断。
5. 代理判断存在一层额外开销，不要在渲染高频路径（如 `v-for` 内每项）反复调用。
6. SSR 中代理状态与客户端一致，但不要跨请求共享已代理的对象。

## 反例

```ts
// 错误：把 ref 当代理判断，得到 false 后错误地又包了一层
if (!isProxy(value)) value = reactive(value)
// 错误：在渲染高频路径中逐项判断，带来额外开销
```

## 示例

```ts
import { isProxy, markRaw, reactive } from 'vue'

// 已经是代理时直接复用，避免二次包装
export function ensureReactive<T extends object>(input: T): T {
  if (isProxy(input)) return input
  return reactive(input)
}

// 第三方实例永远不进响应式系统
const chartInstance = markRaw(initChart())
console.log(isProxy(chartInstance)) // false
```
