---
skill: element-plus
title: Table
category: 组件实例方法
names: [Table]
summary: 表格实例方法：getSelectionRows 取选中、clearSelection 刷新前清理、doLayout 修复错位
---

# `Table`

> Element Plus（element-plus）· 分类：组件实例方法 · [返回目录](../index.md)

## 用途

直接操作表格的运行态：读取 / 清空勾选行、程序化勾选指定行、重算列宽、控制滚动位置。这类操作无法只靠 `props` 完成，必须通过 `TableInstance` 调用。

## 何时使用 / 何时不用

- 用：批量操作前用 `getSelectionRows()` 取当前勾选行。
- 用：刷新数据前 `clearSelection()`，避免旧勾选残留。
- 用：回填「上次选中的行」时用 `toggleRowSelection(row, true)`。
- 用：列宽 / 布局异常（如从隐藏容器切换显示）后调 `doLayout()`。
- 不用：只是想展示数据，用 `:data` 即可。
- 不用：需要在行内做联动选择，用行内 `Checkbox` 自行管理状态更可控。

## 关键 API

| 属性 / 事件 / 插槽                  | 说明与取值           | 默认值或注意事项                              |
| ----------------------------------- | -------------------- | --------------------------------------------- |
| `getSelectionRows()`                | 返回当前勾选的行数据 | 比依赖 `@selection-change` 存一份更可靠       |
| `clearSelection()`                  | 清空全部勾选         | 数据刷新前必须调用                            |
| `toggleRowSelection(row, selected)` | 勾选 / 取消某一行    | 依赖 `row-key` 且对象需与 `data` 中的引用对应 |
| `toggleAllSelection()`              | 全选 / 反选          | 需 `type="selection"` 列                      |
| `doLayout()`                        | 重新计算列宽与布局   | 容器尺寸变化后调用                            |
| `setCurrentRow(row)`                | 设置高亮当前行       | 需开启 `highlight-current-row`                |
| `sort(prop, order)`                 | 触发排序             | 服务端排序请自行请求                          |

## 使用规范

1. 取勾选数据统一用 `getSelectionRows()`，不要只靠 `@selection-change` 的局部变量，容易与真实状态不一致。
2. 每次替换 `data` 前先 `clearSelection()`，否则勾选会串到新数据上（尤其用索引当 `row-key` 时）。
3. `row-key` 必须唯一，`toggleRowSelection` 的回填依赖它；回填对象要与 `data` 中的项匹配。
4. 表格在隐藏容器（`v-show` / 折叠面板）中渲染后显示，必须调 `doLayout()`，否则表头与表体错位。
5. 模板引用标 `ref<TableInstance>()`，避免方法名拼错时没有编译期提示。
6. 树形表格的勾选包含父子联动，取全量选中要结合 `getSelectionRows()` 与业务规则判断。

## 反例

```vue
<!-- 错误：刷新数据前没清理勾选，新数据沿用旧 selection，批量删除会删错 -->
<el-table ref="tableRef" :data="rows" row-key="id">
  <el-table-column type="selection" />
</el-table>
<script setup lang="ts">
async function refresh() {
  rows.value = await api.list() // 旧勾选仍然生效
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { TableInstance } from 'element-plus'
import { ElMessage } from 'element-plus'

const tableRef = ref<TableInstance>()
const rows = ref<{ id: string; no: string }[]>([])
const checkedIds = ref<string[]>([])

async function refresh() {
  tableRef.value?.clearSelection() // 刷新前先清理
  rows.value = await api.list()
  // 回填上次选中项（对象需来自当前 data）
  rows.value.forEach((row) => {
    if (checkedIds.value.includes(row.id)) tableRef.value?.toggleRowSelection(row, true)
  })
}

function batchRemove() {
  const selected = tableRef.value?.getSelectionRows() ?? []
  if (!selected.length) return ElMessage.warning('请先选择数据')
  // 真实项目：await api.remove(selected.map((r) => r.id))
}

// 容器尺寸变化后修复错位
function onResize() {
  tableRef.value?.doLayout()
}
</script>

<template>
  <div @transitionend="onResize">
    <el-table ref="tableRef" :data="rows" row-key="id" highlight-current-row>
      <el-table-column type="selection" width="48" />
      <el-table-column prop="no" label="订单号" min-width="160" />
    </el-table>
    <el-button type="danger" plain @click="batchRemove">批量删除</el-button>
  </div>
</template>
```
