---
skill: ant-design-vue
title: Table
category: 数据展示 Data Display
names: [Table]
summary: 表格用 columns 与 dataSource 配 row-key，服务端分页在 change 里回写，自定义单元格统一走 bodyCell。
---

# `Table`

> 返回目录：[index.md](../index.md)

## 用途

以行列形式展示结构化数据，支持排序、筛选、分页、选择与展开，解决多字段对比与批量操作的需求。视觉上是有表头的网格，可固定表头与操作列。

## 何时使用 / 何时不用

- 用：字段多、需要排序筛选对比的数据。
- 用：需要批量选择行执行操作。
- 不用：条目形态各自不同的内容流，改用 `List`。
- 不用：纯静态键值展示，改用 `Descriptions`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                         | 默认值或注意事项            |
| ------------------ | ---------------------------------- | --------------------------- |
| `columns`          | 含 `title` / `dataIndex` / `width` | 固定列用 `fixed`            |
| `dataSource`       | 数据数组                           | 与 `rowKey` 配合            |
| `rowKey`           | 行唯一键字段名或函数               | 必填，缺失会导致勾选错行    |
| `pagination`       | 分页配置或 `false`                 | 服务端分页需受控            |
| `@change`          | 分页/排序/筛选变化                 | 参数含 pagination 与 sorter |
| `#bodyCell`        | 自定义单元格                       | 参数含 `record` / `text`    |

## 使用规范

1. 按需引入 `import { Table } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `row-key` 必须唯一且稳定，用数组下标会导致删除后勾选与展开错行。
3. 服务端分页与排序全部在 `@change` 中回写参数并重新请求，不要前端切片。
4. 自定义渲染统一走 `#bodyCell`，不要在 `columns` 里拼 HTML 字符串。

## 反例

```vue
<!-- 错误：漏了 row-key，分页又按当前页长度计算 -->
<a-table :columns="columns" :data-source="rows" :pagination="{ total: rows.length }" />
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { Table } from 'ant-design-vue'

const state = reactive({ rows: [] as any[], total: 0, page: 1, pageSize: 10 })
const columns = [
  { title: '订单号', dataIndex: 'id', width: 160 },
  { title: '金额', dataIndex: 'amount', width: 120 },
]
const load = async () => {
  const res = await fetch(`/api/orders?page=${state.page}&size=${state.pageSize}`)
  const data = await res.json()
  state.rows = data.list
  state.total = data.total
}
// 服务端分页：回写页码后重新请求
const onChange = (p: any) => {
  state.page = p.current
  state.pageSize = p.pageSize
  load()
}
load()
</script>

<template>
  <a-table
    :columns="columns"
    :data-source="state.rows"
    row-key="id"
    :pagination="{ current: state.page, pageSize: state.pageSize, total: state.total }"
    :scroll="{ x: 600 }"
    @change="onChange"
  />
</template>
```
