---
skill: element-plus
title: Carousel
category: 数据展示
names: [Carousel, CarouselItem]
summary: 图片轮播，必须显式设置 height，子项 name 用于 setActiveItem 精确定位
---

# `Carousel` / `CarouselItem`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

在固定区域内循环切换多张图片或内容卡片，带指示器与左右箭头，可自动播放。常用于首页 banner、产品图集、活动位。

## 何时使用 / 何时不用

- 用：首页 banner、运营活动位需要自动轮播。
- 用：商品多图展示，用户可手动左右切换。
- 用：需要在多张宣传图之间过渡，且高度一致。
- 不用：承载需要用户填写的表单或长文本（自动轮播会把输入切走）。
- 不用：内容块之间是并列关系且都需要看到，用 `Tabs` 或栅格布局。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                           | 默认值或注意事项                    |
| --------------------- | ------------------------------------ | ----------------------------------- |
| `height`              | 轮播区域高度，如 `360px`             | 必填，不设高度时容器塌陷看不到内容  |
| `interval`            | 自动切换间隔（ms）                   | 默认 `3000`，`0` 表示不自动播放     |
| `autoplay`            | 是否自动播放                         | 默认 `true`，表单类内容必须关闭     |
| `indicator-position`  | `outside` / `none`                   | 默认内部，`none` 可隐藏指示点       |
| `arrow`               | 切换箭头显示策略                     | 默认 `hover`，触屏建议 `always`     |
| `type`                | `card` 卡片化样式                    | 默认普通样式                        |
| `@change`             | 切换回调 `(currentIndex, prevIndex)` | 用于埋点或联动外部标题              |
| `CarouselItem` `name` | 该页标识                             | 配合组件实例的 `setActiveItem` 定位 |

## 使用规范

1. 必须显式设置 `height`（或让父级有确定高度），`Carousel` 不会根据内容自动撑高。
2. 所有 `CarouselItem` 的图片尺寸比例要一致，否则切换时高度抖动（配合 `fit` 或 `object-fit`）。
3. 自动播放时 `interval` 不要小于 3000ms，且鼠标悬浮时应暂停（组件默认行为，勿覆盖）。
4. 轮播图必须有可读的替代文本或相邻标题，纯图 banner 需配 `alt`，否则信息不可访问。
5. 需要外部按钮控制时用组件实例的 `setActiveItem(name或索引)`，不要自己改内部 DOM。
6. 首屏 banner 图片必须压缩并预加载第一张，否则会出现空白首帧与 CLS 偏移。

## 反例

```vue
<!-- 错误：没有设置 height，容器高度为 0，页面看不到轮播内容 -->
<el-carousel>
  <el-carousel-item v-for="img in banners" :key="img.id">
    <img :src="img.url" />
  </el-carousel-item>
</el-carousel>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const carouselRef = ref()
const banners = [
  { name: 'a', url: '/banner-1.jpg', title: '年终大促' },
  { name: 'b', url: '/banner-2.jpg', title: '新品上架' },
]
const activeIndex = ref(0)

function onChange(current: number) {
  activeIndex.value = current
}

function go(index: number) {
  // 通过实例方法定位到指定页
  carouselRef.value?.setActiveItem(index)
}
</script>

<template>
  <el-carousel ref="carouselRef" height="320px" :interval="4000" arrow="always" @change="onChange">
    <el-carousel-item v-for="item in banners" :key="item.name" :name="item.name">
      <img :src="item.url" :alt="item.title" class="banner" />
    </el-carousel-item>
  </el-carousel>

  <div class="dots">
    <el-button v-for="(item, i) in banners" :key="item.name" link @click="go(i)">
      {{ item.title }}
    </el-button>
  </div>
</template>
```
