---
skill: vue3
title: v-for
category: 内置指令
names: [v-for]
summary: 按数组、对象或数字范围循环渲染，必须配合唯一 key
---

# `v-for`

> 返回目录：[index.md](../index.md)

## 用途

遍历数组、对象或数字范围重复渲染元素或组件，是列表渲染的唯一内置指令。
属于内置指令，与 `:key` 强绑定，key 的选择直接决定列表更新的正确性与性能。

## 何时使用 / 何时不用

- 用：渲染后端返回的列表数据。
- 用：遍历配置对象生成表单项、菜单项。
- 用：按索引生成固定数量的骨架占位。
- 不用：列表极大且需要滚动优化，应配合虚拟滚动组件。
- 不用：只是为了少写重复模板，可考虑抽组件。

## 签名与返回值

```vue
<li v-for="(item, index) in list" :key="item.id">{{ item.name }}</li>
<li v-for="(value, key, index) in obj" :key="key">{{ key }}: {{ value }}</li>
<li v-for="n in 10" :key="n">{{ n }}</li>
```

无返回值；`in` 与 `of` 等价，数组拿到值与索引，对象拿到值、键与索引。

| 参数 / 选项 | 类型                | 说明与默认值                                         |
| ----------- | ------------------- | ---------------------------------------------------- |
| 数组        | `T[]`               | 参数为 `(item, index)`                               |
| 对象        | `Record<string, T>` | 参数为 `(value, key, index)`，顺序基于 `Object.keys` |
| 数字        | `number`            | 从 1 迭代到该数字                                    |
| `:key`      | `string \| number`  | 必须提供业务唯一值                                   |

## 使用规范

1. 必须写 `:key`，用业务唯一 id 而不是数组下标，否则删除中间项会导致状态错位。
2. 不要与 `v-if` 写在同一元素，`v-if` 先求值且拿不到循环变量。
3. 循环内避免调用方法或写复杂表达式，提前用 `computed` 算好数据。
4. 遍历对象不保证历史顺序稳定，依赖顺序时先转成数组。
5. 列表项是组件时 `key` 放在组件上，不要放在内部根元素。
6. 数据频繁整体替换时配合 `v-memo` 或虚拟滚动控制渲染成本。

## 反例

```vue
<!-- 错误：用下标作 key，删除首项后剩余项状态全部错位 -->
<li v-for="(row, i) in rows" :key="i">{{ row.name }}</li>
<!-- 错误：v-if 与 v-for 同元素，条件拿不到循环变量 -->
<li v-for="row in rows" v-if="row.active" :key="row.id">{{ row.name }}</li>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

interface Row {
  id: string
  name: string
  active: boolean
}
const rows = ref<Row[]>([])

// 过滤放在 computed，模板中不做重复计算
const visibleRows = computed(() => rows.value.filter((r) => r.active))
</script>

<template>
  <ul>
    <!-- key 用业务 id；条件过滤放在数据层 -->
    <li v-for="(row, index) in visibleRows" :key="row.id">{{ index + 1 }}. {{ row.name }}</li>
  </ul>
</template>
```
