---
skill: vueuse
title: useArrayFilter
category: Array 数组
names: [useArrayFilter, useArrayMap, useArrayFind, useArrayFindIndex, useArrayFindLast]
summary: 对响应式数组做筛选、映射与查找，返回随数组变化重算的派生结果
---

# `useArrayFilter` / `useArrayMap` / `useArrayFind` / `useArrayFindIndex` / `useArrayFindLast`

> VueUse（vueuse）· 分类：Array 数组
> 返回目录：[index.md](../index.md)

## 用途

把 `filter` / `map` / `find` / `findIndex` / `findLast` 套在响应式数组上，返回 `ComputedRef`，数组或元素变化时自动重算。用于列表派生视图（已选行、可见列、按 id 定位某项），让模板保持声明式而不必塞内联箭头函数。

## 何时使用 / 何时不用

- 用：从原始列表派生筛选后的展示列表。
- 用：把列表映射为展示结构（如把对象数组映射为选项数组）。
- 用：按 id 定位当前选中项、计算其在列表中的下标。
- 不用：需要排序 + 筛选 + 分页多级组合，写一个完整 `computed` 更易读。
- 不用：结果会被大量子组件消费且数组巨大，考虑 `useSorted` + 虚拟列表优化。
- 不用：需要去重、差集等集合运算，改用 `useArrayUnique` / `useArrayDifference`。

## 签名与返回值

```ts
const visible = useArrayFilter(list, (item) => item.enabled)
const names = useArrayMap(list, (item) => item.name)
const current = useArrayFind(list, (item) => item.id === activeId.value)
const index = useArrayFindIndex(list, (item) => item.id === activeId.value)
```

| 参数 / 选项 | 类型                          | 说明与默认值                                               |
| ----------- | ----------------------------- | ---------------------------------------------------------- |
| `list`      | `Ref<T[]>`                    | 源数组，需为 ref / computed 才有跟随能力                   |
| `fn`        | `(item, index, array) => any` | 各自对应原生方法的回调                                     |
| 查找结果    | `T \| undefined`              | `useArrayFind` / `useArrayFindLast` 未找到时为 `undefined` |
| 下标结果    | `number`                      | `useArrayFindIndex` 未找到时为 `-1`                        |

全部返回 `ComputedRef`（`filter` / `map` 返回新数组，`find` 返回元素引用），无需手动清理。

## 使用规范

1. 传入 ref 而不是 `list.value`：传值只在调用时快照一次，后续变更不重算。
2. `find` 系列找不到时是 `undefined`，模板里要判空（`current?.name`），否则渲染报错。
3. `useArrayFindIndex` 返回 `-1`，用它做 `slice` 或索引访问前必须判断，`-1` 会取到最后一个元素。
4. 回调内不要产生副作用，`computed` 依赖变化时会重复执行。
5. 元素对象深层属性变化不会触发重算，除非数组被整体替换或源是深响应。
6. 多个派生结果依赖同一数组时，评估是否合并成一个 `computed` 返回对象，减少重复遍历。
7. SSR 安全：纯计算可在 `setup` 顶层使用，回调内不要访问 `window`。
8. `map` 派生结果用于 `v-for` 时给稳定 `key`，避免每次重算导致组件重建。

## 反例

```ts
// 错误：传数组值，后续 rows 变化派生的列表不变
const visible = useArrayFilter(rows.value, (r) => r.enabled)

// 错误：findIndex 返回 -1 时直接做索引运算
const prev = list.value[index.value - 1] // index 为 -1 时取到倒数第二项
```

## 示例

```vue
<script setup lang="ts">
import { useArrayFilter, useArrayFind, useArrayMap } from '@vueuse/core'
import { computed, ref } from 'vue'

interface User {
  id: number
  name: string
  enabled: boolean
}

const users = ref<User[]>([
  { id: 1, name: '张三', enabled: true },
  { id: 2, name: '李四', enabled: false },
])
const activeId = ref(1)
const showDisabled = ref(false)

// 传 ref，users / showDisabled 变化都会重算
const visibleUsers = useArrayFilter(users, (u) => showDisabled.value || u.enabled)
const options = useArrayMap(visibleUsers, (u) => ({ label: u.name, value: u.id }))
const activeUser = useArrayFind(users, (u) => u.id === activeId.value)

const title = computed(() => activeUser.value?.name ?? '未选择')
</script>

<template>
  <select v-model="activeId">
    <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
  </select>
  <p>{{ title }}</p>
</template>
```
