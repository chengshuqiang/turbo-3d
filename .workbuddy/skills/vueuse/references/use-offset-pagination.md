---
skill: vueuse
title: useOffsetPagination
category: Utilities 工具
names: [useOffsetPagination]
summary: 管理页码、每页条数与总条数的换算，并给出翻页与边界判断
---

# `useOffsetPagination`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

只做分页的"计算与状态"：`currentPage`、`currentPageSize`、`pageCount`、`isFirstPage`、`isLastPage`、`next()` / `prev()`，把手写取整、边界判断、页大小换算集中掉。数据获取、`total` 的来源与加载状态仍由调用方负责。

## 何时使用 / 何时不用

- 用：表格/列表需要页码、每页条数与总页数联动。
- 用：需要"上一页/下一页"按钮的禁用状态。
- 用：需要把页码与页大小上传给接口作为查询参数。
- 不用：需要自动请求、缓存、loading 状态，配合 TanStack Query 或自己的请求封装。
- 不用：无限滚动或游标分页（cursor/token），它的 offsets 语义不适用。
- 不用：只是简单翻页且只有一页，直接用 `ref` 记页码即可。

## 签名与返回值

```ts
const { currentPage, currentPageSize, pageCount, next, prev } = useOffsetPagination(options?)
```

| 参数 / 选项                                         | 类型            | 说明与默认值                              |
| --------------------------------------------------- | --------------- | ----------------------------------------- |
| `options.total`                                     | `number`        | 总条数，来自接口；缺失时 `pageCount` 不准 |
| `options.page`                                      | `number`        | 初始页码，默认 `1`                        |
| `options.pageSize`                                  | `number`        | 每页条数，默认 `10`                       |
| `options.onPageChange` / `options.onPageSizeChange` | `(ctx) => void` | 页码/页大小变化回调，可用于触发请求       |

返回 `currentPage` / `currentPageSize` / `pageCount`（`Ref<number>`）、`isFirstPage` / `isLastPage`（`Ref<boolean>`）与 `next()` / `prev()`。无需手动清理。

## 使用规范

1. 页码从 1 开始，接口若用 0 基或 `offset`，转换要在请求层统一做，不要在两处混用。
2. 修改 `pageSize` 后必须把 `currentPage` 重置为 1，否则可能越过新的 `pageCount` 导致空列表。
3. `total` 必须来自接口最新返回，删除数据后不更新会让"最后一页"显示空表。
4. 翻页请求必须自己处理竞态（序号或取消），快速连点会让旧页结果覆盖新页。
5. `prev()` 在第一页、`next()` 在最后一页会被边界拦住，但仍建议按钮加 `disabled` 提升可用性。
6. 页码与 URL query 同步时用 `@vueuse/router` 的 `useRouteQuery`，不要手动 `history.replaceState`。
7. SSR 安全：初始值与 URL 保持一致可避免水合差异，服务端首屏页码需由 query 决定。
8. 后端返回的 `total` 与实际列表长度不一致时以 `total` 计算 `pageCount`，但要防止 `0` 条时除零得到 `NaN`。

## 反例

```ts
// 错误：改页大小不重置页码，第 5 页配 100 条/页后越界成空列表
watch(pageSize, () => fetchList())

// 错误：用旧 total 判断，删除最后一页数据后仍显示"下一页"可点
const { next } = useOffsetPagination({ total: 100 })
```

## 示例

```vue
<script setup lang="ts">
import { useOffsetPagination } from '@vueuse/core'
import { ref, watch } from 'vue'

const total = ref(0)
const rows = ref<Row[]>([])
const loading = ref(false)
let seq = 0

const { currentPage, currentPageSize, pageCount, isFirstPage, isLastPage, next, prev } =
  useOffsetPagination({
    total,
    page: 1,
    pageSize: 20,
    onPageSizeChange: ({ currentPageSize: size }) => {
      currentPage.value = 1 // 页大小变化后回到第一页
      pageSize.value = size
    },
    onPageChange: () => load(),
  })

async function load() {
  const current = ++seq
  loading.value = true
  try {
    const res = await api.list({ page: currentPage.value, pageSize: currentPageSize.value })
    if (current !== seq) return // 丢弃过期响应
    rows.value = res.list
    total.value = res.total // 总条数必须刷新
  } finally {
    if (current === seq) loading.value = false
  }
}

load()
</script>

<template>
  <table>
    <tbody>
      <tr v-for="r in rows" :key="r.id">
        <td>{{ r.name }}</td>
      </tr>
    </tbody>
  </table>
  <button :disabled="isFirstPage" @click="prev()">上一页</button>
  <span>{{ currentPage }} / {{ pageCount || 1 }}</span>
  <button :disabled="isLastPage" @click="next()">下一页</button>
</template>
```
