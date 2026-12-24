---
skill: element-plus
title: TableV2
category: 组件实例方法
names: [TableV2]
summary: 虚拟表格定位方法，scrollToRow 按索引定位、setScrollPosition 按像素滚动，依赖固定行高
---

# `TableV2`

> Element Plus（element-plus）· 分类：组件实例方法 · [返回目录](../index.md)

## 用途

在虚拟滚动表格里程序化控制滚动位置：定位到指定行（搜索命中行、跳转到第 N 条）、按像素恢复上次滚动位置。因为行是动态渲染的，必须通过实例方法而不是操作 DOM。

## 何时使用 / 何时不用

- 用：搜索结果需要滚动定位到命中的那一行。
- 用：切换详情 / 刷新后恢复用户上次的滚动位置。
- 用：需要在表格顶部新增一行并滚动到顶部。
- 不用：普通小表格定位，`Table` 的直接渲染 + `scrollIntoView` 即可。
- 不用：只想高亮某行而不滚动，直接改行样式 / 数据标记。

## 关键 API

| 属性 / 事件 / 插槽                             | 说明与取值        | 默认值或注意事项               |
| ---------------------------------------------- | ----------------- | ------------------------------ |
| `scrollToRow(rowIndex, strategy?)`             | 滚动到指定行索引  | 索引从 `0` 开始，依赖固定行高  |
| `scrollTo(top, left?)`                         | 滚动到指定像素    | 部分版本以 `scrollTo` 形式提供 |
| `setScrollPosition({ scrollTop, scrollLeft })` | 设置滚动位置      | 单位 px，需与行高计算一致      |
| 依赖 `row-height`                              | 固定行高          | 行高不一致时定位会偏移         |
| 依赖 `row-key`                                 | 行唯一标识        | 缺失时行复用会导致定位错乱     |
| 实例类型                                       | `TableV2Instance` | 模板引用必须标注类型           |

## 使用规范

1. 定位方法依赖 `row-height` 固定，若通过 CSS 改变行高，必须同步 `row-height`，否则滚动位置会偏。
2. `scrollToRow` 的索引是 `data` 数组下标，翻页 / 过滤后要基于当前数据重新计算。
3. 调用前必须确保表格已渲染且拿到实例，异步数据渲染后要 `await nextTick()`。
4. 恢复滚动位置应在数据加载完成后执行一次，不要在每次 `data` 变化时都重置，会打断用户滚动。
5. 模板引用标注 `ref<TableV2Instance>()`，避免方法名写错无提示。
6. 定位只是视觉动作，命中行的数据仍需业务侧单独维护（如高亮标记），不要依赖滚动位置表达状态。

## 反例

```vue
<!-- 错误：数据还没渲染就调用 scrollToRow，索引越界或定位到错误行 -->
<script setup lang="ts">
async function jump(index: number) {
  tableRef.value?.scrollToRow(index) // data 仍是空的
  rows.value = await api.list()
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { TableV2Instance } from 'element-plus'

const tableRef = ref<TableV2Instance>()
const rows = ref<{ id: string; no: string }[]>([])
const columns = [{ key: 'no', dataKey: 'no', title: '订单号', width: 200 }]

// 数据渲染完成后再定位
async function jumpTo(targetNo: string) {
  rows.value = await api.list()
  await nextTick()
  const index = rows.value.findIndex((row) => row.no === targetNo)
  if (index >= 0) tableRef.value?.scrollToRow(index)
}

// 恢复上次滚动位置
async function restore(scrollTop: number) {
  await nextTick()
  tableRef.value?.setScrollPosition({ scrollTop, scrollLeft: 0 })
}
</script>

<template>
  <el-table-v2
    ref="tableRef"
    :columns="columns"
    :data="rows"
    :width="800"
    :height="480"
    :row-height="44"
    row-key="id"
  />
</template>
```
