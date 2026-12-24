---
skill: vueuse
title: useArrayReduce
category: Array 数组
names: [useArrayReduce, useArrayUnique, useArrayDifference]
summary: 对响应式数组做聚合统计、去重与差集运算，返回自动重算的派生值
---

# `useArrayReduce` / `useArrayUnique` / `useArrayDifference`

> VueUse（vueuse）· 分类：Array 数组
> 返回目录：[index.md](../index.md)

## 用途

`useArrayReduce` 把响应式数组聚合成一个值（合计金额、总条数、分组统计）；`useArrayUnique` 输出去重后的新数组；`useArrayDifference` 取出「在 A 中但不在 B 中」的元素（如权限差集、待移除项）。三者在源数组变化时自动重算。

## 何时使用 / 何时不用

- 用：购物车、报表需要对列表做求和/计数/分组。
- 用：标签、id 列表去重后展示。
- 用：计算"已授权但未勾选""已添加但未保存"等差集。
- 不用：需要复杂多步聚合（先分组再排序再取前 N），写完整 `computed` 更好读。
- 不用：需要对象深比较去重，先映射出唯一键再用 `useArrayUnique` 接收基本类型数组。
- 不用：只需要一次性计算，用原生 `reduce` 即可。

## 签名与返回值

```ts
const total = useArrayReduce(list, (sum, item) => sum + item.price, 0)
const unique = useArrayUnique(list)
const diff = useArrayDifference(a, b)
```

| 参数 / 选项    | 类型                      | 说明与默认值                             |
| -------------- | ------------------------- | ---------------------------------------- |
| `list`         | `Ref<T[]>`                | 源数组，需为 ref / computed 才有跟随能力 |
| `fn`           | `(acc, item, index) => R` | `useArrayReduce` 的累加函数              |
| `initialValue` | `R`                       | 累加初始值；不传时以首元素为初始值       |
| `compareFn`    | `(a, b) => boolean`       | 去重/差集的比较函数，默认严格相等        |

`useArrayReduce` 返回 `ComputedRef<R>`；`useArrayUnique` / `useArrayDifference` 返回 `ComputedRef<T[]>`（新数组，不修改源）。

## 使用规范

1. `useArrayUnique` 默认按 `===` 比较，对象数组只有同一引用才会被判重，务必先 `map` 出 id。
2. `useArrayDifference` 的比较函数参数顺序会影响结果，写自定义比较时先确认哪个是"候选元素"。
3. `useArrayReduce` 不传初始值时，空数组会返回 `undefined`，金额/计数类务必传 `0`。
4. 累加函数必须纯函数，不要在里面 `push` 到外部数组；需要分组时用 `computed` 返回新对象。
5. 元素为普通数字用 `+=` 时注意浮点精度，金额建议先转整数分累加再还原。
6. 源数组深层属性变化不会触发重算，需整体替换数组或使用深响应源。
7. SSR 安全：纯计算，但不要在回调内读浏览器 API，服务端没有 `window`。
8. 结果数组用于 `v-for` 时提供稳定 `key`，避免重算后全量重建 DOM。

## 反例

```ts
// 错误：对象数组去重，引用不同导致全部保留
const unique = useArrayUnique(rows) // rows: [{ id: 1 }, { id: 1 }] 仍是两条

// 错误：不传初始值，空数组时合计是 undefined，模板渲染 "undefined"
const total = useArrayReduce(rows, (sum, r) => sum + r.price)
```

## 示例

```vue
<script setup lang="ts">
import { useArrayDifference, useArrayReduce, useArrayUnique } from '@vueuse/core'
import { ref, computed } from 'vue'

interface Item {
  id: number
  price: number
  tag: string
}

const cart = ref<Item[]>([
  { id: 1, price: 1999, tag: '手机' },
  { id: 2, price: 299, tag: '配件' },
])

// 传初始值 0，避免空数组返回 undefined
const totalCents = useArrayReduce(cart, (sum, i) => sum + Math.round(i.price * 100), 0)
const total = computed(() => (totalCents.value / 100).toFixed(2))

const tagList = useArrayUnique(computed(() => cart.value.map((i) => i.tag)))

const saved = ref<number[]>([1])
const unsavedIds = useArrayDifference(
  computed(() => cart.value.map((i) => i.id)),
  saved,
)
</script>

<template>
  <p>合计：¥{{ total }}</p>
  <p>标签：{{ tagList.join('、') }}</p>
  <p>待保存：{{ unsavedIds.join(', ') }}</p>
</template>
```
