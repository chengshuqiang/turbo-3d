---
skill: element-plus
title: Empty
category: 数据展示
names: [Empty]
summary: 空数据占位，description 写可行动文案，表格与列表通过插槽接入
---

# `Empty`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

在「有容器但没数据」时填充一块带插图的占位区，并给出下一步指引（新建、调整筛选）。它解决的是列表从「空白一片」到「用户知道该做什么」之间的落差。

## 何时使用 / 何时不用

- 用：列表、卡片区、搜索结果为空时。
- 用：表格无数据，通过 `el-table` 的 `#empty` 插槽接入。
- 用：需要区分「没有数据」与「筛选无结果」两种文案。
- 不用：数据正在请求中，此时应显示 `v-loading` 或 `Skeleton`。
- 不用：请求失败，应显示错误态与「重试」按钮，而不是「暂无数据」。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值     | 默认值或注意事项                     |
| ------------------ | -------------- | ------------------------------------ |
| `description`      | 描述文案       | 默认「暂无数据」，建议改成可行动文案 |
| `image`            | 自定义图片地址 | 默认内置插图                         |
| `image-size`       | 图片尺寸（px） | 默认 `160`，表格内可调小到 80 左右   |
| `#default`         | 底部操作区     | 放「新建」「清空筛选」按钮           |
| `#image`           | 完全自定义插图 | 需要品牌插画时使用                   |
| `#description`     | 自定义描述     | 需要富文本或链接时使用               |

## 使用规范

1. 必须区分三种状态：加载中（`v-loading`）、空数据（`Empty`）、加载失败（错误提示 + 重试），不要都用 `Empty`。
2. `description` 要写清原因与出路（「没有符合条件的订单，试试清空筛选」），避免只写「暂无数据」。
3. 首次进入的空态要有主操作（新建 / 导入），筛选无结果则给「清空筛选」，两者文案与按钮不同。
4. 表格里用 `#empty` 插槽接入，并把 `image-size` 调小，否则会把表体撑得很高。
5. 空态不要与分页器同时出现误导信息，空数据时隐藏或禁用分页。
6. 不要用空态掩盖接口错误，前端异常必须显式提示，否则问题被长期忽略。

## 反例

```vue
<!-- 错误：请求还没结束就显示「暂无数据」，用户会认为确实没有记录 -->
<el-empty v-if="!list.length" description="暂无数据" />
<el-table v-else :data="list" />
<!-- 缺少 loading 状态判断 -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(false)
const list = ref<{ id: string }[]>([])
const keyword = ref('')

async function fetchList() {
  loading.value = true
  try {
    // 真实项目：list.value = await api.list({ keyword: keyword.value })
  } finally {
    loading.value = false
  }
}

function clearFilter() {
  keyword.value = ''
  fetchList()
}
</script>

<template>
  <div v-loading="loading" class="table-wrap">
    <el-table :data="list" row-key="id">
      <el-table-column prop="id" label="订单号" min-width="160" />
      <template #empty>
        <!-- 区分空原因，给出可行动出口 -->
        <el-empty :image-size="90" :description="keyword ? '没有符合条件的订单' : '还没有任何订单'">
          <el-button v-if="keyword" @click="clearFilter">清空筛选</el-button>
          <el-button v-else type="primary">新建订单</el-button>
        </el-empty>
      </template>
    </el-table>
  </div>
</template>
```
