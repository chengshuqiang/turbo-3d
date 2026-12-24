---
skill: ant-design-vue
title: Skeleton
category: 反馈 Feedback
names: [Skeleton]
summary: 首屏骨架用 loading 配 avatar 与 rows，形状贴近真实内容，避免加载完成时布局大幅跳动。
---

# `Skeleton`

> 返回目录：[index.md](../index.md)

## 用途

在数据返回前用灰色占位块勾勒内容结构，解决首屏空白与内容突然插入造成的跳动问题。视觉上是模拟文字行与头像的灰条。

## 何时使用 / 何时不用

- 用：首屏列表、详情卡片的首次加载。
- 用：切换筛选后的局部内容刷新。
- 不用：操作耗时很短（<300ms），直接用内容或 `Spin`。
- 不用：表格加载，直接用 `Table` 的 `:loading`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值           | 默认值或注意事项      |
| ------------------ | -------------------- | --------------------- |
| `loading`          | 布尔，为真时显示骨架 | 加载完成需置 `false`  |
| `active`           | 布尔，显示动画       | 弱网等待时提升感知    |
| `avatar`           | 布尔或配置对象       | 有头像的列表开启      |
| `paragraph`        | 布尔或 `{ rows }`    | 用 `rows` 控制行数    |
| `title`            | 布尔或标题配置       | 详情页常保留          |
| `#default`         | 真实内容             | 由 `loading` 控制切换 |

## 使用规范

1. 按需引入 `import { Skeleton } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 骨架行数与真实内容平均行数接近，差异太大会造成二次跳动。
3. 真实内容放 `#default` 插槽，由 `loading` 切换，不要写两套 if 分支。
4. 加载期间给容器固定 `min-height`，避免骨架消失后滚动位置抖动。
5. 列表里渲染 3~5 个整体骨架，不要每个条目单独骨架。

## 反例

```vue
<!-- 错误：骨架只有一行，真实内容十行，加载后页面高度剧变 -->
<a-skeleton :loading="loading" :paragraph="{ rows: 1 }">
  <div v-html="longHtml" />
</a-skeleton>
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Skeleton } from 'ant-design-vue'

const loading = ref(true)
const detail = ref<{ title: string; desc: string } | null>(null)

// 请求结束后关闭骨架，容器保持同高避免跳动
onMounted(async () => {
  const res = await fetch('/api/detail')
  detail.value = await res.json()
  loading.value = false
})
</script>

<template>
  <div style="min-height: 180px">
    <a-skeleton :loading="loading" avatar active :paragraph="{ rows: 4 }">
      <h3>{{ detail?.title }}</h3>
      <p>{{ detail?.desc }}</p>
    </a-skeleton>
  </div>
</template>
```
