---
skill: vue3
title: isReadonly
category: 响应式：工具
names: [isReadonly]
summary: 判断值是否为 readonly 或 shallowReadonly 创建的只读代理
---

# `isReadonly`

> 返回目录：[index.md](../index.md)

## 用途

检测一个值是否为 `readonly` / `shallowReadonly` 产生的只读代理，用于库代码避免重复包装。
属于响应式工具 API，常与 `isProxy`、`isReactive` 配合判断对象形态。

## 何时使用 / 何时不用

- 用：库代码判断入参是否已只读，避免再包一层浪费性能。
- 用：调试「为什么赋值没有生效」，确认对象是否被只读包装。
- 用：封装 store 时校验对外暴露的 state 是否已保护。
- 不用：想阻止修改，应直接使用 `readonly`，判断本身不提供保护。
- 不用：判断是否为响应式，用 `isReactive`。

## 签名与返回值

```ts
isReadonly(value: unknown): boolean
```

只读代理返回 `true`；普通对象、`reactive`、`ref` 返回 `false`。

| 参数 / 选项 | 类型                     | 说明与默认值                          |
| ----------- | ------------------------ | ------------------------------------- |
| `value`     | `unknown`                | 任意值，不会抛错                      |
| 返回值      | `boolean`                | 覆盖 `readonly` 与 `shallowReadonly`  |
| 特殊情形    | `readonly(reactive({}))` | 同时满足 `isReadonly` 与 `isReactive` |

## 使用规范

1. 只读代理可能同时是响应式代理，两个判断不互斥，需要时都要检查。
2. 它只反映包装形态，`Object.freeze` 冻结的对象返回 `false`。
3. 不要用它做权限校验，运行时只是告警，无法阻止绕过。
4. 库函数中检测到只读时应跳过写入逻辑，而不是强制解包后写入。
5. 判断有开销，不要在渲染高频路径中逐项调用。
6. SSR 两端一致，但不要跨请求共享同一个只读代理。

## 反例

```ts
// 错误：用只读判断代替真正的只读包装
if (isReadonly(state)) state.count = 1 // 判断通过也不代表能写

// 错误：认为 isReadonly 为 true 就一定不是响应式的
if (isReadonly(state)) return state // 它可能同时是 reactive
```

## 示例

```ts
import { isReadonly, reactive, readonly } from 'vue'

const state = reactive({ count: 0 })
const view = readonly(state)

console.log(isReadonly(state)) // false
console.log(isReadonly(view)) // true

// 库函数：已只读就不再重复包装
export function toReadonly<T extends object>(input: T) {
  return isReadonly(input) ? input : readonly(input)
}
```
