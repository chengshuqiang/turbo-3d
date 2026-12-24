---
skill: element-plus
title: Pagination
category: 数据展示
names: [Pagination]
summary: 服务端分页器，current-page 与 page-size 受控，请求统一放在 change 事件
---

# `Pagination`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

为长列表 / 表格提供分页导航：显示总数、切换页码、调整每页条数、跳转指定页。它只负责「当前想看第几页、每页几条」这组状态，真实数据由业务按这组参数去请求。

## 何时使用 / 何时不用

- 用：服务端分页的表格、卡片列表，需要总数与页码导航。
- 用：需要用户可切换每页条数（10 / 20 / 50）。
- 用：数据总量较大（> 100 条），全量滚动加载体验差。
- 不用：数据只有几十条且一次能加载完，直接展示或本地切片即可。
- 不用：移动端信息流更依赖下拉加载，用 `v-infinite-scroll`。

## 关键 API

| 属性 / 事件 / 插槽                 | 说明与取值                                           | 默认值或注意事项                 |
| ---------------------------------- | ---------------------------------------------------- | -------------------------------- |
| `v-model:current-page`             | 当前页码                                             | 必须受控，便于复位到第 1 页      |
| `v-model:page-size`                | 每页条数                                             | 必须受控，与 `page-sizes` 配合   |
| `total`                            | 数据总条数                                           | 必填，缺省时页码无法计算         |
| `page-sizes`                       | 可选每页条数                                         | 默认 `[10, 20, 30, 40, 50, 100]` |
| `layout`                           | 组成项，如 `total, sizes, prev, pager, next, jumper` | 按需组合，移动端精简             |
| `@change`                          | 页码或条数变化 `(currentPage, pageSize)`             | 统一在这里触发请求               |
| `@size-change` / `@current-change` | 分别监听条数 / 页码                                  | 只监听其中一个会漏事件           |
| `hide-on-single-page`              | 只有一页时隐藏                                       | 默认 `false`，小列表可开启       |

## 使用规范

1. `current-page` 与 `page-size` 必须用 `v-model:` 受控绑定，禁止用 `:current-page` 单向传值。
2. 请求统一放 `@change`（或 `@size-change` + `@current-change` 都监听），只监听 `@current-change` 会漏掉条数变化。
3. 切换每页条数后必须把 `current-page` 复位为 1，否则会请求到不存在的页码。
4. 筛选条件变化时同样要复位页码，否则用户在第 5 页改筛选会看到空列表。
5. `total` 必须用后端返回的真实总数，禁止用「当前页条数」估算。
6. 请求期间禁用分页（`:disabled`）或加 loading，避免用户快速点击产生并发请求错乱。

## 反例

```vue
<!-- 错误：只监听 current-change，切换每页条数时不请求；且条数变化没复位页码 -->
<el-pagination
  v-model:current-page="page"
  v-model:page-size="size"
  :total="total"
  @current-change="fetch"
/>
```

## 示例

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

const page = ref(1)
const size = ref(20)
const total = ref(0)
const list = ref<{ id: string }[]>([])
const loading = ref(false)
const keyword = ref('')

async function fetchList() {
  loading.value = true
  try {
    const res = await api.list({ page: page.value, size: size.value, keyword: keyword.value })
    list.value = res.items
    total.value = res.count // 必须用后端总数
  } finally {
    loading.value = false
  }
}

// 条数变化时复位到第一页，再请求
function onSizeChange() {
  page.value = 1
  fetchList()
}

// 筛选变化也要复位页码
watch(keyword, () => {
  page.value = 1
  fetchList()
})
</script>

<template>
  <el-table v-loading="loading" :data="list" row-key="id">
    <el-table-column prop="id" label="订单号" min-width="160" />
  </el-table>

  <el-pagination
    v-model:current-page="page"
    v-model:page-size="size"
    :total="total"
    :page-sizes="[20, 50, 100]"
    :disabled="loading"
    layout="total, sizes, prev, pager, next, jumper"
    @current-change="fetchList"
    @size-change="onSizeChange"
  />
</template>
```
