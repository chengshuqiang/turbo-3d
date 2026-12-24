---
skill: vue3
title: v-memo
category: 内置指令
names: [v-memo]
summary: 按依赖数组跳过子树更新，用于长列表局部冻结渲染
---

# `v-memo`

> 返回目录：[index.md](../index.md)

## 用途

当依赖数组中的值都没有变化时，跳过该元素及其子树的更新，直到依赖变化才重新渲染。
属于内置指令（Vue 3.2+），用于长列表或重子树中避免无意义的重复渲染。

## 何时使用 / 何时不用

- 用：大列表里每项渲染成本高，只在关键字段变化时更新。
- 用：配合 `v-for` 缓存未变化的行。
- 用：子树很重而更新条件明确的场景。
- 不用：普通组件的性能问题，先用 `computed`、`v-once`、拆分组件优化。
- 不用：依赖项判断不准确，漏写依赖会导致视图不更新，风险高于收益。

## 签名与返回值

```vue
<li v-for="row in rows" :key="row.id" v-memo="[row.id, row.status]">
  {{ row.name }} - {{ row.status }}
</li>
```

无返回值；依赖数组按浅比较判断，全部相等则跳过该节点及其子树的更新。

| 参数 / 选项 | 类型            | 说明与默认值                 |
| ----------- | --------------- | ---------------------------- |
| 依赖数组    | `any[]`         | 必须包含所有会影响渲染的值   |
| 空数组      | `[]`            | 等价 `v-once`，只渲染一次    |
| 比较方式    | 浅比较（`===`） | 对象需传具体字段而非整个对象 |

## 使用规范

1. 依赖数组必须列出所有影响渲染的值，漏写会导致该变化时视图不更新。
2. 使用浅比较，对象与数组请传具体字段，传整个对象通常永远判定为「变了」。
3. `v-memo` 与 `v-for` 同用时必须写在同一个元素上，且必须有唯一 `key`。
4. 它只跳过更新，不销毁节点，内部状态与 DOM 仍保留。
5. 依赖越少越有效，依赖很多时缓存命中率低，收益不如拆分组件。
6. 不要用它掩盖响应式设计问题，先确认数据粒度是否合理。

## 反例

```vue
<!-- 错误：漏写依赖，价格变化后视图不更新 -->
<li v-for="row in rows" :key="row.id" v-memo="[row.id]">{{ row.price }}</li>

<!-- 错误：依赖传整个对象，浅比较几乎总是判定变化 -->
<li v-for="row in rows" :key="row.id" v-memo="[row]">{{ row.name }}</li>
```

## 示例

```vue
<script setup lang="ts">
interface Row {
  id: string
  name: string
  score: number
  status: 'on' | 'off'
}
defineProps<{ rows: Row[] }>()
</script>

<template>
  <ul>
    <!-- 只有 id 或 status 变化时才重新渲染该行 -->
    <li v-for="row in props.rows" :key="row.id" v-memo="[row.id, row.status]">
      <strong>{{ row.name }}</strong>
      <span>{{ row.score }}</span>
      <em>{{ row.status }}</em>
    </li>
  </ul>
</template>
```
