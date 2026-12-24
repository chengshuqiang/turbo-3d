---
skill: vueuse
title: useElementSize
category: Elements 元素
names: [useElementSize, useElementBounding]
summary: 用 ResizeObserver 实时读取元素宽高或位置包围盒，返回响应式尺寸
---

# `useElementSize` / `useElementBounding`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`useElementSize` 通过 `ResizeObserver` 持续输出元素的 `width` / `height`，用于容器高度自适应、图表重绘、按尺寸切换布局。`useElementBounding` 额外给出 `top` / `left` / `right` / `bottom` / `x` / `y`，用于跟随定位的浮层与滚动视差。

## 何时使用 / 何时不用

- 用：图表容器尺寸变化后需要重新 `resize()`。
- 用：虚拟列表、瀑布流需要真实容器宽高计算列数。
- 用：浮层要跟随目标元素位置（`useElementBounding` 的 `update()` 手动刷新）。
- 不用：只需要一次性读取尺寸，直接用 `el.getBoundingClientRect()` 更轻。
- 不用：用宽高做响应式断点判断，改用 `useMediaQuery` / `useBreakpoints`。
- 不用：监听整页滚动来算位置，改用 `useWindowScroll`。

## 签名与返回值

```ts
const { width, height } = useElementSize(target, options?)
const { top, left, bottom, right, width, height, update } = useElementBounding(target, options?)
```

| 参数 / 选项            | 类型                                                          | 说明与默认值                                             |
| ---------------------- | ------------------------------------------------------------- | -------------------------------------------------------- |
| `target`               | `MaybeElementRef`                                             | 元素 ref、DOM 节点或返回节点的函数；为空时值为 0         |
| `options.box`          | `'content-box' \| 'border-box' \| 'device-pixel-content-box'` | 默认 `'content-box'`，`useElementBounding` 不支持该选项  |
| `options.windowScroll` | `boolean`                                                     | 仅 `useElementBounding`：默认 `true`，随窗口滚动重算位置 |
| `options.windowResize` | `boolean`                                                     | 仅 `useElementBounding`：默认 `true`，随窗口尺寸重算位置 |

前者返回两个 `Ref<number>`；后者返回六个 `Ref<number>` 加一个 `update()` 手动刷新函数。基于 `useResizeObserver`，随组件卸载自动断开，无需手动 `stop`。

## 使用规范

1. SSR 安全：服务端无 `ResizeObserver`，初始值恒为 0；不要用初始 0 做"是否渲染"的条件，否则首帧会闪。
2. `target` 必须是已挂载元素，`ref` 在 `onMounted` 后才有值，直接消费宽度时先判 `width.value > 0`。
3. 尺寸变化常触发重计算，回调里别直接做重活，套一层 `useDebounceFn` 或 `watch` 后再处理。
4. `useElementBounding` 的 `update()` 在图片加载完、字体替换、动画结束后要手动调用，否则位置是旧值。
5. 需要绝对坐标（相对文档）时保留 `windowScroll: true`；只要视口内相对位置就关掉它以减少重算。
6. `box` 选 `border-box` 才包含 border 与 padding，按设计稿写死逻辑时容易算错。
7. 元素用 `v-if` 控制时 ref 会短暂为 `null`，此时尺寸回落到 0，不要据此重置业务状态。
8. 大量实例（列表每项都监听）开销显著，优先监听容器一个节点再自行均分。

## 反例

```ts
// 错误：setup 顶层直接用初始值做条件，SSR 与首帧都是 0
const el = useTemplateRef<HTMLElement>('wrap')
const { width } = useElementSize(el)
const show = computed(() => width.value > 768) // 首屏永远 false

// 错误：只监听容器高度却用了默认 content-box，padding 变化不触发
```

## 示例

```vue
<script setup lang="ts">
import { useDebounceFn, useElementSize } from '@vueuse/core'
import { useTemplateRef, watch } from 'vue'

const chartEl = useTemplateRef<HTMLDivElement>('chart')
const { width, height } = useElementSize(chartEl)

// 尺寸变化频繁，防抖后再重绘图表
const redraw = useDebounceFn((w: number, h: number) => {
  if (w === 0 || h === 0) return // 元素未挂载或隐藏
  chartInstance?.resize(w, h)
}, 100)

watch([width, height], ([w, h]) => redraw(w, h))
</script>

<template>
  <div ref="chart" class="chart-box" />
</template>
```
