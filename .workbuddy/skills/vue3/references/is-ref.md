---
skill: vue3
title: isRef
category: 响应式：工具
names: [isRef]
summary: 判断值是否为 ref 或计算属性等引用对象，供通用工具函数取值
---

# `isRef`

> 返回目录：[index.md](../index.md)

## 用途

检测传入值是否为 `ref`、`computed`、`customRef` 等带 `.value` 的引用对象。
属于响应式工具 API，是编写兼容「值或 ref」入参的通用函数时的标准判断方式。

## 何时使用 / 何时不用

- 用：工具函数同时接受普通值与 `ref`，需要决定是否取 `.value`。
- 用：遍历混合结构时区分引用与普通字段。
- 用：库代码校验入参形态并给出清晰报错。
- 不用：想统一处理「值/ref/getter」三种入参，用 `toValue`。
- 不用：判断是否响应式代理，用 `isReactive` 或 `isProxy`。

## 签名与返回值

```ts
isRef(value: unknown): value is Ref
```

返回 `true` 时类型收窄为 `Ref`；`reactive` 对象、普通对象、原始值返回 `false`。

| 参数 / 选项 | 类型                  | 说明与默认值                                |
| ----------- | --------------------- | ------------------------------------------- |
| `value`     | `unknown`             | 任意值，不会抛错                            |
| 返回值      | `boolean`（类型守卫） | `ref`、`computed`、`shallowRef` 均为 `true` |
| 判断依据    | `__v_isRef` 标记      | 手写的 `{ value }` 对象返回 `false`         |

## 使用规范

1. 不要用 `typeof value.value !== 'undefined'` 判断 ref，普通对象也可能有 `value` 字段。
2. `computed` 与 `shallowRef` 都返回 `true`，需要区分时再检查 `.effect` 或来源。
3. 模板中 ref 已自动解包，拿到的不是 ref 本身，别在模板里用它做判断。
4. 判断为 `true` 后再取 `.value`，否则普通值会被误取导致 `undefined`。
5. 判断存在开销，避免在渲染高频路径中逐项调用。
6. 需要同时支持 getter 时不要写两层判断，直接用 `toValue`。

## 反例

```ts
// 错误：用结构特征猜 ref，普通对象也被误判
if (typeof input.value !== 'undefined') return input.value

// 错误：判断前就取 .value，普通值场景直接报错
const v = isRef(input) ? input.value : input.value
```

## 示例

```ts
import { isRef, type Ref } from 'vue'

// 统一取值：普通值原样返回，ref 取 .value
export function resolveValue<T>(input: T | Ref<T>): T {
  return isRef(input) ? input.value : input
}

const count = ref(0)
console.log(resolveValue(count)) // 0
console.log(resolveValue(10)) // 10
```
