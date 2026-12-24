---
skill: vue3
title: computed
category: 响应式：核心
names: [computed]
summary: 声明带缓存的派生状态，依赖变化才重新求值，替代内联表达式
---

# `computed`

> 返回目录：[index.md](../index.md)

## 用途

根据其他响应式数据计算派生值，只有依赖变化时才重新求值，其余时间复用缓存。
属于响应式核心 API，分为只读与可写两种形态，是替代模板内复杂表达式的标准手段。

## 何时使用 / 何时不用

- 用：由 props 或状态派生的展示值，如全名、金额格式化、过滤后的列表。
- 用：多个模板位置复用同一计算结果，避免重复执行。
- 用：需要可写派生值，如全选状态、分页页码与查询参数互转。
- 不用：需要副作用或异步请求，用 `watch` 或事件回调。
- 不用：只在一处使用且极廉价的表达式，直接在模板里写更易读。

## 签名与返回值

```ts
computed<T>(getter: () => T): ComputedRef<T>
computed<T>(options: { get: () => T; set: (value: T) => void }): WritableComputedRef<T>
```

返回带 `.value` 的响应式引用；只读形态赋值会告警，可写形态通过 `set` 回写。

| 参数 / 选项 | 类型                     | 说明与默认值               |
| ----------- | ------------------------ | -------------------------- |
| `get`       | `() => T`                | 求值函数，必须是同步纯函数 |
| `set`       | `(value: T) => void`     | 仅可写形态需要             |
| 返回值      | `ComputedRef<T>`         | 只读，`.value` 为计算结果  |
| 返回值      | `WritableComputedRef<T>` | 可读写，赋值触发 `set`     |

## 使用规范

1. `get` 中只放纯计算，禁止发请求、改状态、写 `console.log` 等副作用。
2. 只读 `computed` 不要赋值，需要双向时用 `get`/`set` 形式或 `defineModel`。
3. 依赖必须来自响应式源，读取普通变量不会建立依赖，值永远不更新。
4. 每次求值返回新对象会让下游 `watch` 每次触发，必要时比对或拆成细粒度 `computed`。
5. 模板里优先用 `computed` 而非内联复杂表达式。
6. 需要异步派生值时用 `watch` + `ref` 存结果，`computed` 不能返回 Promise。

## 反例

```ts
// 错误：在 getter 里修改状态，形成隐式副作用与循环风险
const total = computed(() => {
  count.value += 1
  return count.value * 2
})
// 错误：异步 getter 返回的是 Promise，模板拿不到数据
const user = computed(async () => fetchUser(id.value))
```

## 示例

```ts
import { computed, ref } from 'vue'

interface Row {
  id: string
  checked: boolean
}
const rows = ref<Row[]>([])

// 只读派生：过滤数组，依赖 rows 变化才重算
const checkedRows = computed(() => rows.value.filter((r) => r.checked))

// 可写派生：全选状态与列表双向同步
const allChecked = computed<boolean>({
  get: () => rows.value.length > 0 && rows.value.every((r) => r.checked),
  set: (value) => {
    rows.value = rows.value.map((r) => ({ ...r, checked: value }))
  },
})
```
