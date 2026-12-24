---
skill: element-plus
title: Skeleton
category: 数据展示
names: [Skeleton, SkeletonItem]
summary: 首屏骨架占位，行数与真实内容接近，禁止与 v-loading 同时出现
---

# `Skeleton` / `SkeletonItem`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

在数据返回前先用灰块勾勒出即将出现的内容结构（标题、段落、头像、图片），让等待过程有「形状感」，减少布局跳动与焦虑感。它比遮罩式的 `v-loading` 更贴近最终布局。

## 何时使用 / 何时不用

- 用：首屏列表、详情页、卡片的首次加载。
- 用：布局结构固定、可预知内容形状的页面。
- 用：需要在加载期间保持页面高度、避免 CLS 抖动。
- 不用：局部刷新或按钮提交，用 `v-loading` 或按钮 `:loading`。
- 不用：同一区域不要同时使用两者，会出现两层占位互相遮挡。

## 关键 API

| 属性 / 事件 / 插槽       | 说明与取值                                                                      | 默认值或注意事项                         |
| ------------------------ | ------------------------------------------------------------------------------- | ---------------------------------------- |
| `loading`                | 是否显示骨架                                                                    | 默认 `false`；`false` 时渲染默认插槽内容 |
| `animated`               | 展示闪光动画                                                                    | 默认 `false`，首屏建议开启               |
| `rows`                   | 段落占位行数                                                                    | 默认 `3`，应与真实文本行数接近           |
| `count`                  | 重复渲染次数                                                                    | 默认 `1`，列表骨架用它铺多张卡片         |
| `SkeletonItem` `variant` | `text` / `h1` / `h3` / `p` / `caption` / `button` / `image` / `circle` / `rect` | 默认 `text`                              |
| `SkeletonItem` `style`   | 尺寸微调                                                                        | 常用于把 `image` / `rect` 设为固定宽高   |
| `#default`               | 加载完成后渲染的真实内容                                                        | 与 `loading` 联动，避免手写 `v-if`       |

## 使用规范

1. `rows` / `count` 要与真实内容规模接近，只画 1 行而实际有 10 行会造成明显跳动。
2. 必须用 `loading` 属性控制显隐（内部自动渲染默认插槽），不要再手写 `v-if` 双份模板。
3. 禁止与 `v-loading` 叠加在同一区域，会出现遮罩 + 骨架双重占位。
4. 骨架块尺寸尽量与真实元素一致，尤其是图片 / 头像，否则内容渲染时页面会二次位移。
5. 骨架只是过渡，请求失败要切到错误态并给重试，不能永远显示灰块。
6. 动画用 `animated` 即可，不要自写 `@keyframes` 覆盖内部类，暗色主题下容易失效。

## 反例

```vue
<!-- 错误：同时开骨架与 loading，遮罩盖住骨架，页面闪烁两次 -->
<div v-loading="loading">
  <el-skeleton :loading="loading" :rows="6" animated>
    <div>{{ content }}</div>
  </el-skeleton>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const loading = ref(true)
const detail = ref<{ title: string; desc: string } | null>(null)

onMounted(async () => {
  try {
    detail.value = await api.getDetail() // 真实请求
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <!-- 骨架与真实内容共用一套模板，通过 loading 切换 -->
  <el-skeleton :loading="loading" animated :rows="4">
    <template #template>
      <el-skeleton-item variant="h3" style="width: 40%" />
      <el-skeleton-item variant="image" style="width: 120px; height: 120px; margin: 16px 0" />
      <el-skeleton-item v-for="i in 3" :key="i" variant="text" />
    </template>
    <template #default>
      <h3>{{ detail?.title }}</h3>
      <p>{{ detail?.desc }}</p>
    </template>
  </el-skeleton>
</template>
```
