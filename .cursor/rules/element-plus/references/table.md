---
skill: element-plus
title: Table
category: 数据展示
names: [Table]
summary: 后台主表格，row-key 必填且唯一，列宽用 min-width，操作列固定在右侧
---

# `Table`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

以行列形式展示结构化的多条记录，支持排序、筛选、多选、展开行、树形数据、固定列与合计行。它是后台系统最核心的数据组件，通常与 `Pagination` 配合做服务端分页。

## 何时使用 / 何时不用

- 用：多条同类记录需要横向对比（订单列表、用户列表）。
- 用：需要行选择后批量操作（`type="selection"`）。
- 用：需要固定操作列在右侧，长表格横向滚动时仍可点。
- 不用：展示单个对象的字段，用 `Descriptions`。
- 不用：超过 1000 行且需一次性渲染，用 `TableV2` 虚拟滚动。

## 关键 API

| 属性 / 事件 / 插槽        | 说明与取值                 | 默认值或注意事项                         |
| ------------------------- | -------------------------- | ---------------------------------------- |
| `data`                    | 行数据数组                 | 必填，配合 `v-loading` 展示加载态        |
| `row-key`                 | 行唯一标识                 | 开启选择 / 展开 / 树形时必填，禁止用索引 |
| `border` / `stripe`       | 边框 / 斑马纹              | 后台列表建议 `border`                    |
| `height` / `max-height`   | 固定表头                   | 设 `max-height` 后表头固定、表体滚动     |
| `@selection-change`       | 勾选变化 `(rows)`          | 批量操作的数据来源                       |
| `@sort-change`            | 排序变化 `{ prop, order }` | 服务端排序时转成请求参数                 |
| `TableColumn` `min-width` | 列最小宽度                 | 优先于固定 `width`，适配不同屏宽         |
| `TableColumn` `fixed`     | `left` / `right`           | 操作列用 `right`                         |

## 使用规范

1. `row-key` 必填且用业务唯一字段（如 `id`），用索引会在翻页或刷新后导致勾选错行。
2. 列宽优先用 `min-width` 而非固定 `width`，固定宽度在不同分辨率下容易出现空白或挤压。
3. 数据刷新前先调实例的 `clearSelection()`，否则旧的勾选会残留到新数据上。
4. 服务端排序 / 筛选统一在 `@sort-change`、`@filter-change` 中转换参数并重新请求，不要在本地二次排序。
5. `#default` 插槽里禁止做重计算（如每行 `filter` 全量数组），500 行 × 多次遍历会明显卡顿。
6. 操作列 `fixed="right"` 时必须给固定 `width`，否则按钮换行后固定层错位。

## 反例

```vue
<!-- 错误：用数组下标当 row-key，翻页后勾选会串到别的行 -->
<el-table :data="rows" :row-key="(row, index) => index">
  <el-table-column type="selection" width="48" />
  <el-table-column prop="id" label="订单号" />
</el-table>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { TableInstance } from 'element-plus'
import { ElMessage } from 'element-plus'

const tableRef = ref<TableInstance>()
const loading = ref(false)
const rows = ref<{ id: string; no: string; amount: number }[]>([])
const selection = ref<typeof rows.value>([])

async function fetchList() {
  loading.value = true
  try {
    tableRef.value?.clearSelection() // 刷新前清理旧勾选
    rows.value = await api.list() // 真实请求
  } finally {
    loading.value = false
  }
}

function onSortChange({ prop, order }: { prop: string; order: string | null }) {
  // 交给服务端排序
  api.list({ sortBy: order ? prop : undefined, sortOrder: order ?? undefined })
}

function batchRemove() {
  if (!selection.value.length) return ElMessage.warning('请先选择数据')
  // 真实项目：await api.remove(selection.value.map((r) => r.id))
}
</script>

<template>
  <el-table
    ref="tableRef"
    v-loading="loading"
    :data="rows"
    row-key="id"
    border
    @selection-change="selection = $event"
    @sort-change="onSortChange"
  >
    <el-table-column type="selection" width="48" />
    <el-table-column prop="no" label="订单号" min-width="180" show-overflow-tooltip />
    <el-table-column prop="amount" label="金额" min-width="120" sortable="custom" />
    <el-table-column label="操作" width="120" fixed="right">
      <template #default="{ row }">
        <el-button link type="primary" @click="batchRemove">{{ row.no }}</el-button>
      </template>
    </el-table-column>
  </el-table>
</template>
```
