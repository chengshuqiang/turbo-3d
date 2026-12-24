---
skill: element-plus
title: Avatar
category: 数据展示
names: [Avatar]
summary: 头像展示，src 加载失败必须在 @error 回退到图标或姓名首字，避免空白
---

# `Avatar`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

以小尺寸圆形或方形展示用户 / 组织形象，支持图片、图标、文字三种内容形态，并可裁切图片适配。列表、评论区、导航栏头部信息都靠它快速建立「这是谁」的视觉识别。

## 何时使用 / 何时不用

- 用：用户头像、组织 logo，需要统一尺寸与形状。
- 用：头像图片可能缺失时，用文字首字母或图标兜底。
- 用：需要在头像右上角叠加状态点，与 `Badge` 组合。
- 不用：需要展示完整图片并可放大预览，用 `Image`。
- 不用：需要上传并裁剪头像，用 `Upload` + 自研裁剪，`Avatar` 只管展示。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                           | 默认值或注意事项                     |
| ------------------ | ---------------------------------------------------- | ------------------------------------ |
| `src`              | 图片地址                                             | 加载失败必须靠 `@error` 兜底         |
| `size`             | `large` / `default` / `small` 或数字                 | 默认 `default`，数字表示像素         |
| `shape`            | `circle` / `square`                                  | 默认 `circle`                        |
| `fit`              | `fill` / `contain` / `cover` / `none` / `scale-down` | 默认 `cover`，人像建议保持 `cover`   |
| `icon`             | 图标组件                                             | 无图时作为兜底内容                   |
| `alt`              | 图片替代文本                                         | 必须填写，否则读屏用户信息缺失       |
| `@error`           | 图片加载失败                                         | 在此切换到图标或首字母               |
| `#default`         | 自定义兜底内容                                       | 常放姓名首字，注意字号随 `size` 调整 |

## 使用规范

1. 必须处理 `@error`：把 `src` 置空并回退到 `icon` 或首字母，否则会留下破图或空白圆。
2. `alt` 必须填写用户姓名或「某某的头像」，纯装饰性头像也要给空 `alt` 而不是省略。
3. 不要在外层再手写圆形裁切与 `overflow: hidden`，`Avatar` 已处理，重复裁切会导致描边断掉。
4. 列表里大量头像加载易抖动，必须给固定 `size`，不要依赖内容撑开。
5. 头像图片地址应走 CDN 并带尺寸参数，禁止直接加载原图，列表 50 个头像会拖垮首屏。
6. 文字兜底只取 1~2 个字符（中文取姓、英文取首字母大写），长姓名会溢出圆形。

## 反例

```vue
<!-- 错误：没有 @error 兜底，图片 404 时头像区域是空白 -->
<el-avatar :src="user.avatar" :size="40" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { UserFilled } from '@element-plus/icons-vue'

const props = defineProps<{ name: string; avatar?: string }>()
const broken = ref(false)

// 中文取姓，英文取首字母
const initial = computed(() => {
  const name = props.name?.trim() ?? ''
  if (!name) return '?'
  return /^[a-zA-Z]/.test(name) ? name[0].toUpperCase() : name.slice(0, 1)
})

function onError() {
  broken.value = true // 加载失败后改用文字兜底
}
</script>

<template>
  <el-avatar :size="40" :src="broken ? undefined : avatar" :alt="`${name} 的头像`" @error="onError">
    <el-icon v-if="!initial"><UserFilled /></el-icon>
    <span v-else>{{ initial }}</span>
  </el-avatar>
</template>
```
