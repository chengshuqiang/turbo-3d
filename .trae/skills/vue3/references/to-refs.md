---
skill: vue3
title: toRefs
category: 响应式：工具
names: [toRefs]
summary: 把响应式对象转为 ref 集合，解构后仍保持响应性
---

# `toRefs`

> 返回目录：[index.md](../index.md)

## 用途

把 `reactive` 对象或 `props` 的每个属性转成独立 `ref`，解构出来继续响应。
属于响应式工具 API，是「想解构又不想丢响应性」时的标准解法。

## 何时使用 / 何时不用

- 用：需要从 `reactive` 表单对象中解构几个字段给模板或子函数。
- 用：组合式函数返回 `reactive` 状态时，用 `toRefs` 保证使用方解构不丢响应。
- 用：把 `props` 批量转成 ref 传给下游。
- 不用：只是访问属性，直接 `state.count` 即可。
- 不用：对象本身是 `ref`，直接 `.value` 即可，`toRefs` 只处理对象。

## 签名与返回值

```ts
toRefs<T extends object>(object: T): ToRefs<T>
```

返回普通对象，键与源一致、值为 `ref`；与源属性双向同步，只处理第一层。

| 参数 / 选项 | 类型        | 说明与默认值               |
| ----------- | ----------- | -------------------------- |
| `object`    | `object`    | `reactive` 对象或 `props`  |
| 返回值      | `ToRefs<T>` | 键值均为 `Ref` 的普通对象  |
| 深度        | 1 层        | 嵌套对象仍以原始值形式返回 |

## 使用规范

1. 解构 `reactive` 之前必须用它，直接解构得到的是普通值，后续变化不反映。
2. 只处理第一层，嵌套对象解构后仍会丢失响应性。
3. 返回的是新对象，原对象与 ref 双向同步，修改任一侧都生效。
4. `props` 转出的 ref 只读，赋值会告警，需要改值走事件。
5. 不要对 `ref` 调用 `toRefs`，它会按对象属性遍历，结果不符合预期。
6. 大量字段时按需 `toRef` 单个字段，避免一次性创建整个 ref 集合。

## 反例

```ts
// 错误：直接解构 reactive，count 变成普通值，不再响应
const state = reactive({ count: 0 })
const { count } = state

// 错误：对 ref 使用 toRefs
const list = ref([])
const refs = toRefs(list)
```

## 示例

```ts
import { reactive, toRefs } from 'vue'

interface Form {
  keyword: string
  page: number
  total: number
}

const form = reactive<Form>({ keyword: '', page: 1, total: 0 })

// 解构后仍是 ref，模板与函数中使用都保持响应
const { keyword, page, total } = toRefs(form)

// 组合式函数返回时同一思路，使用方可安全解构
export function useFilter() {
  const state = reactive({ keyword: '', page: 1 })
  return { ...toRefs(state), reset: () => (state.keyword = '') }
}
```
