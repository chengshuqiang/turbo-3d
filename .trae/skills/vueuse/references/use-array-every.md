---
skill: vueuse
title: useArrayEvery
category: Array 数组
names: [useArrayEvery, useArraySome, useArrayIncludes, useArrayJoin]
summary: 对响应式数组做全称、存在、包含与拼接判断，返回随数组变化重算的值
---

# `useArrayEvery` / `useArraySome` / `useArrayIncludes` / `useArrayJoin`

> VueUse（vueuse）· 分类：Array 数组
> 返回目录：[index.md](../index.md)

## 用途

把 `every` / `some` / `includes` / `join` 四种数组判断直接作用在响应式数组上，返回随数组变化自动重算的值。主要用于表头全选态、批量操作按钮可用性、标签拼接展示，省掉在模板里写内联箭头函数（模板内联函数每次渲染都会重建，也难调试）。

## 何时使用 / 何时不用

- 用：表格"全选"复选框需要判断是否所有行都勾选。
- 用：批量删除按钮需要判断是否有任意行选中。
- 用：权限或标签列表需要判断是否包含某项。
- 用：把标签数组拼成一行展示文本。
- 不用：结果要参与复杂多级变换，直接写 `computed` 更清晰。
- 不用：只需要渲染一次、数组不再变化，用普通 `Array.prototype` 方法即可。
- 不用：数组极大且变化频繁，需要自己控制重算范围，可用 `computed` + 手动缓存。

## 签名与返回值

```ts
const allChecked = useArrayEvery(list, (item) => item.checked)
const hasChecked = useArraySome(list, (item) => item.checked)
const hasTag = useArrayIncludes(list, 'vue')
const text = useArrayJoin(list, ', ')
```

| 参数 / 选项 | 类型                              | 说明与默认值                                         |
| ----------- | --------------------------------- | ---------------------------------------------------- |
| `list`      | `Ref<T[]>` 或数组                 | 源数组，传 `ref` / `computed` 才有跟随能力           |
| `fn`        | `(item, index, array) => boolean` | `every` / `some` 的谓词                              |
| `value`     | `T`                               | `useArrayIncludes` 的查找值，按 `SameValueZero` 比较 |
| `separator` | `string`                          | `useArrayJoin` 的分隔符，默认 `,`                    |

返回 `ComputedRef<boolean>` 或 `ComputedRef<string>`，随源数组变更自动重算，无需手动停止。

## 使用规范

1. 源必须是 ref 或 computed：直接传普通数组只得到一次性快照，后续 `push` 不会触发重算。
2. 空数组时 `every` 返回 `true`，做"全选"判断必须先判 `list.length > 0`，否则空列表会显示全选。
3. `useArrayIncludes` 按引用比较对象，对象数组要传原始值（如 id 列表）或自己写 `useArraySome`。
4. 谓词内不要有副作用（发请求、写状态），它会在每次求值时重复执行。
5. SSR 安全：纯计算，但不要在谓词内读浏览器 API，服务端渲染时没有。
6. 数组元素是深层对象时，浅层 `ref` 修改属性不会触发重算，需要 `deep` 响应或整体替换数组。
7. 多个判断共用同一数组时，考虑一个 `computed` 返回对象，减少重复遍历。
8. 大数据量（万级）在每个判断里各遍历一次会造成多次 O(n)，合并为一次 `reduce` 更省。

## 反例

```ts
// 错误：空数组被判定为"全选"，按钮状态错乱
const allChecked = useArrayEvery(rows, (r) => r.checked)
// rows 为空时 allChecked 为 true

// 错误：对象数组用 includes 找对象，引用不同永远 false
const hasRow = useArrayIncludes(rows, { id: 1, checked: true })
```

## 示例

```vue
<script setup lang="ts">
import { useArrayEvery, useArraySome, useArrayJoin } from '@vueuse/core'
import { ref, computed } from 'vue'

interface Row {
  id: number
  name: string
  checked: boolean
}

const rows = ref<Row[]>([
  { id: 1, name: 'A', checked: false },
  { id: 2, name: 'B', checked: false },
])

const isAllChecked = useArrayEvery(rows, (r) => r.checked)
const hasChecked = useArraySome(rows, (r) => r.checked)
// 空列表不应视为全选
const allChecked = computed(() => rows.value.length > 0 && isAllChecked.value)

const selectedNames = useArrayJoin(
  computed(() => rows.value.filter((r) => r.checked).map((r) => r.name)),
  '、',
)

function toggleAll(value: boolean) {
  rows.value = rows.value.map((r) => ({ ...r, checked: value }))
}
</script>

<template>
  <label>
    <input
      type="checkbox"
      :checked="allChecked"
      @change="toggleAll(($event.target as HTMLInputElement).checked)"
    />
    全选
  </label>
  <button :disabled="!hasChecked">批量删除</button>
  <p>已选：{{ selectedNames }}</p>
</template>
```
