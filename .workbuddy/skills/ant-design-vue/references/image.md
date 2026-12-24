---
skill: ant-design-vue
title: Image
category: 数据展示 Data Display
names: [Image]
summary: 带预览的图片组件，src 直接渲染，fallback 配兜底图，多图共用预览时外层包 PreviewGroup。
---

# `Image`

> 返回目录：[index.md](../index.md)

## 用途

展示图片并支持点击放大预览，解决图片加载失败、尺寸不一致与查看原图的问题。视觉上是固定占位比例的图片框，点击后浮出预览层。

## 何时使用 / 何时不用

- 用：商品图、凭证图等需要查看原图的场景。
- 用：需要统一失败兜底与加载占位。
- 不用：装饰性背景图，用 CSS `background-image` 更轻。
- 不用：圆形小头像，改用 `Avatar`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值         | 默认值或注意事项           |
| ------------------ | ------------------ | -------------------------- |
| `src`              | 图片地址           | 必填                       |
| `width` / `height` | 显示尺寸           | 配合 `object-fit` 统一比例 |
| `fallback`         | 加载失败兜底图地址 | 内网图片建议配置           |
| `preview`          | 布尔或配置对象     | 默认开启预览               |
| `placeholder`      | 加载占位内容       | 大图建议开启               |
| `@error`           | 加载失败回调       | 需要埋点或降级时使用       |

## 使用规范

1. 按需引入 `import { Image } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 必须配置 `fallback`，避免线上图片失效时出现破图。
3. 列表缩略图统一宽高并 `object-fit: cover`，避免高低不齐破坏网格。
4. 只读场景可设 `:preview="false"`，防止误触弹出预览。

## 反例

```vue
<!-- 错误：没有兜底图，尺寸不统一，且每张独立预览 -->
<div v-for="img in list" :key="img.id">
  <a-image :src="img.url" />
</div>
```

## 示例

```vue
<script setup lang="ts">
import { Image } from 'ant-design-vue'

const list = [
  { id: 1, url: '/p1.png', alt: '商品图一' },
  { id: 2, url: '/p2.png', alt: '商品图二' },
]
</script>

<template>
  <!-- 统一尺寸 + 失败兜底，同组预览可左右切换 -->
  <a-image-preview-group>
    <a-image
      v-for="it in list"
      :key="it.id"
      :src="it.url"
      :alt="it.alt"
      :width="120"
      :height="120"
      fallback="/placeholder.png"
      style="object-fit: cover"
    />
  </a-image-preview-group>
</template>
```
