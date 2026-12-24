---
skill: ant-design-vue
title: Carousel
category: 数据展示 Data Display
names: [Carousel]
summary: 图片或内容轮播，用 autoplay 控制自动播放，容器必须给定高度，否则图片切换会撑动整页布局。
---

# `Carousel`

> 返回目录：[index.md](../index.md)

## 用途

在同一区域循环切换多屏内容（Banner、图片集、引导页），解决空间有限却要展示多组信息的问题。视觉上是横向滚动区域，底部带指示点。

## 何时使用 / 何时不用

- 用：首页 Banner、活动位轮播。
- 用：产品详情多图画廊。
- 不用：需要用户逐项阅读的表单或表格，轮播会隐藏信息。
- 不用：只是切换视图，改用 `Tabs` 或 `Segmented`。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值           | 默认值或注意事项                |
| ---------------------- | -------------------- | ------------------------------- |
| `autoplay`             | 布尔，自动播放       | 内容重要时不建议开启            |
| `autoplaySpeed`        | 切换间隔             | 单位以安装版本为准，需实测      |
| `dots` / `dotPosition` | 指示点与位置         | 默认 `dots` 开启、位置 `bottom` |
| `effect`               | `scrollx` / `fade`   | 默认 `scrollx`                  |
| `afterChange`          | 切换完成，参数为索引 | 曝光埋点放这里                  |
| `#default`             | 每个直接子元素为一屏 | 子元素需统一高度                |

## 使用规范

1. 按需引入 `import { Carousel } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 容器必须显式设置高度或统一 `aspect-ratio`，否则不同图片高度会导致抖动。
3. 图片固定宽高比并 `object-fit: cover`，避免拉伸变形。
4. 首屏之外的内容懒加载，第一张除外。
5. 自动播放要可暂停（悬停暂停或提供控制按钮），满足可访问性。

## 反例

```vue
<!-- 错误：容器无高度，图片原始尺寸不同导致页面抖动 -->
<a-carousel autoplay>
  <img src="/a.png" />
  <img src="/b.png" />
</a-carousel>
```

## 示例

```vue
<script setup lang="ts">
import { Carousel } from 'ant-design-vue'

const banners = [
  { id: 1, src: '/banner-1.png', alt: '活动一' },
  { id: 2, src: '/banner-2.png', alt: '活动二' },
]
// 曝光埋点在切换完成后上报
const onAfterChange = (index: number) => console.log('曝光', banners[index].id)
</script>

<template>
  <a-carousel autoplay class="banner" @afterChange="onAfterChange">
    <div v-for="it in banners" :key="it.id">
      <img :src="it.src" :alt="it.alt" style="width: 100%; height: 240px; object-fit: cover" />
    </div>
  </a-carousel>
</template>

<style scoped>
.banner {
  height: 240px;
}
</style>
```
