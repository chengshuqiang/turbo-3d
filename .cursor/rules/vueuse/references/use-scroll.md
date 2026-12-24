---
skill: vueuse
title: useScroll
category: Sensors 传感器 / 输入
names: [useScroll, useWindowScroll]
summary: 响应式读取元素或整页的滚动位置，并提供滚动方向与是否到达边界
---

# `useScroll` / `useWindowScroll`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useScroll(el)` 读取某个滚动容器的 `x` / `y`、是否正在滚动、四个方向是否到达边界；`useWindowScroll()` 读取整页滚动位置。用于吸顶头部、滚动进度条、回到顶部按钮、滚动触发动画。

## 何时使用 / 何时不用

- 用：需要按滚动位置切换头部样式（吸顶、透明到实色）。
- 用：需要"回到顶部"按钮的显隐。
- 用：需要知道是否已滚动到底部（配合埋点或加载更多）。
- 不用：需要写回滚动位置，用 `window.scrollTo()` 或元素的 `scrollTo()` 更直接。
- 不用：需要触底加载更多，用 `useInfiniteScroll`。
- 不用：需要元素可见性，用 `useIntersectionObserver`（不依赖滚动事件，更省）。

## 签名与返回值

```ts
const { x, y, isScrolling, arrivedState, directions } = useScroll(el, options?)
const { x: pageX, y: pageY } = useWindowScroll()
```

| 参数 / 选项        | 类型                               | 说明与默认值                         |
| ------------------ | ---------------------------------- | ------------------------------------ |
| `target`           | `MaybeElementRef \| Window`        | 滚动容器，默认 `window`              |
| `options.throttle` | `number`                           | 节流毫秒，默认 `0`（不节流）         |
| `options.idle`     | `number`                           | 停止滚动多久算"滚动结束"，默认 `200` |
| `options.offset`   | `{ top?, bottom?, left?, right? }` | 到达边界的偏移容差，默认 `0`         |

返回 `x` / `y`（`Ref<number>`，注意 `x` 是横向）、`isScrolling`（`Ref<boolean>`）、`arrivedState`（`{ top, bottom, left, right }`）与 `directions`（`{ top, bottom, left, right }`）。

## 使用规范

1. `useScroll()` 不传目标时监听 `window`，但 `window` 的滚动在部分布局里恒为 0（如滚动的是内部容器），必须绑定真正的滚动容器。
2. 容器需要 `overflow: auto/scroll` 且内容溢出，否则 `y` 永远为 0。
3. 滚动事件高频，`throttle` 保持默认 0 会回调很多次，样式驱动建议设 `throttle: 100`。
4. `arrivedState.bottom` 依赖滚动容器的 `scrollHeight`，内容异步加载后需等渲染完成再判断。
5. `x` 是横向滚动值，纵向是 `y`，别把两者写反。
6. 需要在滚动时改布局，用 `transform` 与 CSS 变量，避免读写 `offsetTop` 造成强制同步布局。
7. SSR 安全：服务端没有滚动，初始值恒为 0，不要用它决定首屏结构。
8. 平滑滚动到底部要自己调 `scrollTo({ behavior: 'smooth' })`，本 composable 只读不写。

## 反例

```ts
// 错误：监听 window 但实际滚动的是内部容器，值恒为 0
const { y } = useScroll()

// 错误：把 x 当纵向滚动值使用
const scrollTop = useScroll(el).x
```

## 示例

```vue
<script setup lang="ts">
import { useScroll } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'

const containerEl = useTemplateRef<HTMLElement>('container')

// 节流减少回调次数，offset 给边界留容差
const { y, isScrolling, arrivedState, directions } = useScroll(containerEl, {
  throttle: 100,
  offset: { bottom: 40 },
})

const headerSticky = computed(() => y.value > 60)
const showBackTop = computed(() => y.value > 600)

// 用 transform 驱动指示器，避免布局抖动
const indicatorStyle = computed(() => ({ transform: `scaleY(${Math.min(y.value / 500, 1)})` }))

function backToTop() {
  containerEl.value?.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="page">
    <header :class="{ 'is-sticky': headerSticky, 'is-scrolling': isScrolling }">标题</header>
    <div class="indicator" :style="indicatorStyle" />

    <div ref="container" class="scroll-container">
      <div class="content">长内容…</div>
    </div>

    <button v-if="showBackTop" @click="backToTop">回到顶部</button>
    <p v-if="arrivedState.bottom && directions.bottom">已到底部</p>
  </div>
</template>
```
