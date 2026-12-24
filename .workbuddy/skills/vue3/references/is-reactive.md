---
skill: vue3
title: isReactive
category: 响应式：工具
names: [isReactive]
summary: 判断值是否为 reactive 或 shallowReactive 创建的响应式代理
---

# `isReactive`

> 返回目录：[index.md](../index.md)

## 用途

检测一个值是否为 `reactive` / `shallowReactive` 产生的响应式代理，用于库代码与调试定位。
属于响应式工具 API，与 `isReadonly`、`isProxy` 共同构成响应式形态判断工具集。

## 何时使用 / 何时不用

- 用：编写通用工具函数时判断入参是否已具备响应性。
- 用：调试「为什么视图不更新」，确认对象是否真的被代理。
- 用：库代码需要区分响应式对象与普通快照，决定是否解包。
- 不用：业务组件中判断数据来源，数据形态应在设计阶段定好。
- 不用：判断 `ref`，用 `isRef`；判断只读代理，用 `isReadonly`。

## 签名与返回值

```ts
isReactive(value: unknown): boolean
```

响应式代理返回 `true`；普通对象、`ref`、只读包装的普通对象返回 `false`。

| 参数 / 选项 | 类型                     | 说明与默认值                         |
| ----------- | ------------------------ | ------------------------------------ |
| `value`     | `unknown`                | 任意值，不会抛错                     |
| 返回值      | `boolean`                | 覆盖 `reactive` 与 `shallowReactive` |
| 特殊情形    | `readonly(reactive({}))` | 底层仍是响应式，返回 `true`          |

## 使用规范

1. 判断依据是代理的底层标记，`readonly(reactive(obj))` 也会返回 `true`。
2. `ref` 不是响应式代理，判断它要用 `isRef`；`ref.value` 是对象时才可能是代理。
3. 只读包装的普通对象返回 `false`，不要据此认为它没有响应性。
4. 不要在业务分支里依赖该结果，开发期与生产环境的提示行为不同。
5. 判断存在开销，避免在渲染高频路径中逐项调用。
6. SSR 两端代理行为一致，但不要跨请求复用已代理对象。

## 反例

```ts
// 错误：用 isReactive 判断 ref 是否响应，永远为 false
if (!isReactive(count)) count = ref(count)

// 错误：据返回值判断能否直接修改只读对象
if (isReactive(cfg)) cfg.value = 1
```

## 示例

```ts
import { isReactive, reactive, ref } from 'vue'

const state = reactive({ count: 0 })
console.log(isReactive(state)) // true
console.log(isReactive(ref(0))) // false，ref 不是代理

// 工具函数：已是响应式代理则复用，避免二次包装
export function ensureReactive<T extends object>(input: T): T {
  return isReactive(input) ? input : reactive(input)
}
```
