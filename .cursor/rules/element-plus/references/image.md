---
skill: element-plus
title: Image
category: 数据展示
names: [Image]
summary: 带加载占位与点击预览的图片组件，fit 统一裁切，长列表必须开启 lazy
---

# `Image`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

在页面中展示图片，并在加载中给出占位、失败时给出错误态，点击可放大预览（支持一组图片左右切换、缩放）。相比原生 `<img>` 它补齐了加载体验与预览能力。

## 何时使用 / 何时不用

- 用：商品图、凭证截图等需要点击看大图的场景。
- 用：图片尺寸不统一，需要 `fit="cover"` 统一裁切。
- 用：长列表中大量图片，需要懒加载（`lazy`）。
- 不用：固定尺寸的图标、装饰性小图，直接用原生 `img` 或 `Icon`，避免多套一层预览逻辑。
- 不用：需要上传 / 裁剪，用 `Upload` 配合裁剪库。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                           | 默认值或注意事项                            |
| ------------------ | ---------------------------------------------------- | ------------------------------------------- |
| `src`              | 图片地址                                             | 必填；建议带 CDN 尺寸参数                   |
| `alt`              | 替代文本                                             | 必须填写，缺失会伤害可访问性                |
| `fit`              | `fill` / `contain` / `cover` / `none` / `scale-down` | 默认 `fill`（会拉伸变形），列表图用 `cover` |
| `preview-src-list` | 可预览的图片数组                                     | 不传则点击不预览                            |
| `initial-index`    | 预览时初始显示的索引                                 | 需与 `preview-src-list` 对齐                |
| `lazy`             | 懒加载                                               | 默认 `false`，长列表必须开启                |
| `scroll-container` | 懒加载依赖的滚动容器                                 | 页面内有自定义滚动区时必须传                |
| `@error` / `@load` | 加载失败 / 成功                                      | 失败时切换兜底图或占位                      |

## 使用规范

1. `fit` 必须显式指定，默认 `fill` 会把图片拉伸变形，列表图统一用 `cover`。
2. 长列表必须开 `lazy`；滚动容器不是 window 时还要传 `scroll-container`，否则图片永不加载。
3. `preview-src-list` 与该图 `src` 必须一致，否则点开预览会显示另一张图。
4. 必须提供 `alt`，并处理 `@error` 兜底（占位图或纯色块），避免破图。
5. 大图预览要注意性能：一次不要放入上百张，必要时按需构造预览列表。
6. 图片地址走 CDN 并指定尺寸（缩略图 / 大图两套），列表加载原图会显著拖慢首屏。

## 反例

```vue
<!-- 错误：没有 fit，图片被拉伸；预览列表与 src 不一致，点开是别的图 -->
<el-image :src="row.thumb" :preview-src-list="allImages" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ images: string[]; index: number }>()
const failed = ref(false)

// 预览列表与当前图保持一致
const previewList = computed(() => props.images)

function onError() {
  failed.value = true
}
</script>

<template>
  <el-image
    v-if="!failed"
    :src="images[index]"
    :alt="`商品图 ${index + 1}`"
    fit="cover"
    lazy
    :preview-src-list="previewList"
    :initial-index="index"
    preview-teleported
    class="thumb"
    @error="onError"
  >
    <template #placeholder>
      <div class="ph">加载中</div>
    </template>
    <template #error>
      <div class="ph">图片失效</div>
    </template>
  </el-image>
  <div v-else class="ph">图片失效</div>
</template>
```
