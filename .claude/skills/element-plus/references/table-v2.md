---
skill: element-plus
title: TableV2
category: 数据展示
names: [TableV2]
summary: 虚拟滚动表格，万行数据仍流畅，列配置走 columns 数组，与 Table API 不通用
---

# `TableV2`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

面向大数据量的表格：只渲染可视区域内的行，滚动时动态替换，因此上万行也不卡。它用 `columns` 数组描述列，用 `data` 提供行数据，需要显式给出宽高，样式的自由度低于 `Table`。

## 何时使用 / 何时不用

- 用：行数超过 1000，且需要一次性展示（日志、流水、监控数据）。
- 用：需要固定行高与列宽，滚动过程不能跳动。
- 用：需要在代码里定位到某一行（`scrollToRow`）。
- 不用：普通后台表格（几十~几百行），用 `Table`，API 更简单、生态更完整。
- 不用：需要合并单元格、树形展开、复杂表头，这些 `TableV2` 支持有限，用 `Table`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                       | 默认值或注意事项                                   |
| ------------------ | -------------------------------- | -------------------------------------------------- |
| `columns`          | 列配置数组                       | 必填，每项含 `key` / `dataKey` / `title` / `width` |
| `data`             | 行数据数组                       | 必填，行高由 `row-height` 决定                     |
| `width` / `height` | 表格尺寸                         | 建议显式给出，虚拟滚动依赖可视高度                 |
| `row-height`       | 固定行高（px）                   | 默认 `50`，与单元格内容高度必须一致                |
| `header-height`    | 表头高度                         | 默认 `50`                                          |
| `fixed`            | 固定列                           | 在 `columns` 项上设 `fixed: true`                  |
| `row-key`          | 行唯一标识字段                   | 缺失时行复用会错乱                                 |
| `@row-click`       | 行点击 `({ rowData, rowIndex })` | 行内操作注意阻止冒泡                               |

## 使用规范

1. `TableV2` 不认 `el-table-column` 子组件，必须用 `columns` 数组，两套 API 不能混用。
2. 必须显式给 `height`（或父容器确定高度），否则虚拟滚动无法计算可视行数。
3. `row-height` 必须与实际内容高度一致，内容换行或加内边距会导致行错位、点击命中错误行。
4. `row-key` 必填且业务唯一，用索引会让滚动复用后的行内容串位。
5. 单元格内容需用 `#cell` 插槽自定义时，必须靠 `columns` 项的 `cellRenderer` 或插槽，且保持单行高度。
6. 大数据场景下不要在 `#cell` 里做复杂计算或请求，每行都会执行，开销被放大上千倍。

## 反例

```vue
<!-- 错误：用 Table 的列组件写法，TableV2 完全不渲染列；也没有给 height -->
<el-table-v2 :data="rows">
  <el-table-column prop="id" label="ID" />
</el-table-v2>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const rows = ref(
  Array.from({ length: 5000 }, (_, i) => ({ id: `row-${i}`, name: `记录 ${i}`, amount: i * 2 })),
)

// 列配置：key 唯一，dataKey 对应数据字段
const columns = [
  { key: 'id', dataKey: 'id', title: 'ID', width: 160 },
  { key: 'name', dataKey: 'name', title: '名称', width: 220 },
  { key: 'amount', dataKey: 'amount', title: '金额', width: 140, align: 'right' as const },
]

function onRowClick({ rowData }: { rowData: { id: string } }) {
  // 真实项目：打开详情
  console.log(rowData.id)
}
</script>

<template>
  <!-- 必须显式宽高与固定行高 -->
  <el-table-v2
    :columns="columns"
    :data="rows"
    :width="900"
    :height="520"
    :row-height="44"
    :header-height="44"
    row-key="id"
    fixed
    @row-click="onRowClick"
  />
</template>
```
