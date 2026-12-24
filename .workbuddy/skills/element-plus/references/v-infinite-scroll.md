---
skill: element-plus
title: v-infinite-scroll
category: 指令与服务式 API
names: [v-infinite-scroll]
summary: 触底加载指令，绑定加载函数，容器需固定高度与 overflow，必须自行防重入与终止
---

# `v-infinite-scroll`

> Element Plus（element-plus）· 分类：指令与服务式 API · [返回目录](../index.md)

## 用途

监听容器滚动，接近底部时自动调用加载函数，实现「无限滚动 / 下拉加载更多」。适合信息流、聊天记录、移动端长列表，省去分页器的点击成本。

## 何时使用 / 何时不用

- 用：移动端信息流、消息列表、动态时间线。
- 用：数据无法预知总量、按游标翻页的接口。
- 用：需要沉浸式浏览、不希望用户点分页。
- 不用：后台表格，用 `Pagination` 受控分页更利于定位与分享。
- 不用：数据量很小、一屏可显示完，直接渲染即可。

## 关键 API

| 属性 / 事件 / 插槽          | 说明与取值                        | 默认值或注意事项                   |
| --------------------------- | --------------------------------- | ---------------------------------- |
| `v-infinite-scroll`         | 值为加载函数                      | 触底时会被反复调用，必须自行防重入 |
| `infinite-scroll-disabled`  | 布尔，禁用触发                    | 加载中 / 没有更多时必须置 `true`   |
| `infinite-scroll-distance`  | 距底部多少像素触发                | 默认 `0`，可设 100 提前加载        |
| `infinite-scroll-delay`     | 节流延迟（ms）                    | 默认 `200`                         |
| `infinite-scroll-immediate` | 初始是否立即检查一次              | 默认 `true`，首屏不足时自动加载    |
| 容器要求                    | 必须有固定高度与 `overflow: auto` | 否则滚动事件永远不触发             |

## 使用规范

1. 加载函数入口必须判断 `loading` 与 `noMore`，满足任一条件直接 `return`，否则会连续重复请求。
2. `loading` 必须在 `finally` 复位；`noMore` 在返回空数组或达到总数时置 `true`，并用 `infinite-scroll-disabled` 关掉指令。
3. 容器必须给定高度并设置 `overflow: auto`，让滚动发生在容器内；滚动挂在 window 上时指令无法正确判断。
4. 并发请求要用请求序号或游标保护，丢弃过期响应，避免快速滚动导致数据重复或乱序。
5. 列表底部必须给出状态文案：「加载中」「没有更多了」「加载失败，点击重试」，不能静默停止。
6. 首屏加载和触底加载要复用同一个函数，但首屏要重置游标与列表，避免数据叠加。

## 反例

```vue
<!-- 错误：没有 loading / noMore 判断，容器也没高度，触底一次会打出十几个请求 -->
<div v-infinite-scroll="loadMore">
  <div v-for="item in list" :key="item.id">{{ item.title }}</div>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const list = ref<{ id: string }[]>([])
const loading = ref(false)
const noMore = ref(false)
let cursor = 0

async function loadMore() {
  if (loading.value || noMore.value) return // 防重入与终止
  loading.value = true
  try {
    const res = await api.feed({ cursor, size: 20 })
    if (!res.items.length) {
      noMore.value = true
      return
    }
    list.value.push(...res.items)
    cursor = res.nextCursor
  } finally {
    loading.value = false
  }
}

onMounted(loadMore) // 首屏
</script>

<template>
  <!-- 容器必须固定高度 + overflow -->
  <div
    v-infinite-scroll="loadMore"
    :infinite-scroll-disabled="loading || noMore"
    :infinite-scroll-distance="120"
    class="feed"
  >
    <div v-for="item in list" :key="item.id" class="row">{{ item.id }}</div>
    <p class="status">{{ loading ? '加载中…' : noMore ? '没有更多了' : '上拉加载更多' }}</p>
  </div>
</template>

<style scoped>
.feed {
  height: 480px;
  overflow: auto;
}
</style>
```
