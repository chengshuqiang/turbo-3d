---
skill: vueuse
title: useWindowSize
category: Elements 元素
names: [useWindowSize, useWindowFocus]
summary: 响应式读取窗口宽高与聚焦状态，用于视口布局计算与失焦降级
---

# `useWindowSize` / `useWindowFocus`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`useWindowSize` 输出窗口的 `width` / `height`（含 `resize` 监听，可配置是否包含滚动条、是否节流），用于需要具体像素值的布局计算（画布尺寸、弹窗最大高度）。`useWindowFocus` 输出窗口是否处于聚焦状态，用于失焦时暂停轮询、动画或标记"离开"。

## 何时使用 / 何时不用

- 用：需要具体像素值做计算（列数、缩放比例）。
- 用：弹窗高度需要按视口实时约束。
- 用：窗口失焦时暂停定时任务或视频播放。
- 不用：只需要断点判断（是否移动端），用 `useBreakpoints` / `useMediaQuery`。
- 不用：仅样式层面的响应式，CSS 媒体查询/容器查询足够。
- 不用：需要元素尺寸，用 `useElementSize`。

## 签名与返回值

```ts
const { width, height } = useWindowSize(options?)
const focused = useWindowFocus()
```

| 参数 / 选项                 | 类型                             | 说明与默认值                               |
| --------------------------- | -------------------------------- | ------------------------------------------ |
| `options.includeScrollbar`  | `boolean`                        | 默认 `false`；为 `true` 时宽高含滚动条     |
| `options.listenOrientation` | `boolean`                        | 是否监听屏幕方向变化，默认 `true`          |
| `options.type`              | `'inner' \| 'outer' \| 'visual'` | 取哪个尺寸，默认按 `includeScrollbar` 推导 |

`useWindowSize` 返回 `width` / `height`（`Ref<number>`）；`useWindowFocus` 返回 `Ref<boolean>`。`resize` 监听随组件卸载自动移除。

## 使用规范

1. SSR 安全：服务端没有 `window`，初始值为 `0`，用它算出的布局在首帧会为 0，必须先判 `width > 0`。
2. `resize` 高频触发，若在 `watch` 里做重活（重绘、请求），必须加防抖/节流。
3. 移动端滚动、地址栏收起都会触发 `resize`，导致布局频繁变化，需要区分"真正尺寸变化"与"工具栏显隐"。
4. `includeScrollbar` 影响是否包含滚动条宽度，按设计稿对齐时容易差 15px 左右，需与实际样式保持一致。
5. 窗口尺寸不代表容器尺寸，侧边栏展开/收起不会触发 `resize`，此时要用 `useElementSize`。
6. `useWindowFocus` 在浏览器窗口切换标签页、切到其他应用时会变化，但 `iframe` 内部有自己的焦点语义。
7. 用它做"是否展开某面板"的判断时，切窗口可能触发多次变化，注意防抖与状态复位。
8. 不要在 `setup` 顶层把尺寸写进内联样式再用 CSS 覆盖，容易出现首帧跳动。

## 反例

```ts
// 错误：直接按 width 计算列数，首帧为 0 导致除零或空白
const { width } = useWindowSize()
const columns = Math.floor(width.value / 200) // 0 列

// 错误：失焦时不暂停，动画继续消耗 CPU
useRafFn(animate) // 未结合 useWindowFocus
```

## 示例

```vue
<script setup lang="ts">
import {
  useDebounceFn,
  useElementSize,
  useIntervalFn,
  useWindowFocus,
  useWindowSize,
} from '@vueuse/core'
import { computed, ref, useTemplateRef, watch } from 'vue'

const { width } = useWindowSize({ includeScrollbar: false })
const focused = useWindowFocus()

// 首帧 width 为 0，先判空再计算，避免 0 列布局
const columns = computed(() => (width.value ? Math.max(1, Math.floor(width.value / 240)) : 1))

// 真实容器尺寸（侧边栏收起时窗口不变，这里才准）
const gridEl = useTemplateRef<HTMLElement>('grid')
const { width: gridWidth } = useElementSize(gridEl)
const redraw = useDebounceFn(() => chartInstance?.resize(), 150)
watch(gridWidth, redraw)

// 失焦暂停轮询
const { pause, resume } = useIntervalFn(() => api.poll(), 5000)
watch(focused, (v) => (v ? resume() : pause()))
</script>

<template>
  <div ref="grid" class="grid" :style="{ gridTemplateColumns: `repeat(${columns}, 1fr)` }">
    <slot />
  </div>
  <p v-if="!focused">窗口已失焦，轮询已暂停</p>
</template>
```
