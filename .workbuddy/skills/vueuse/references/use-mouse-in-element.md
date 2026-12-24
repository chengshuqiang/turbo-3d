---
skill: vueuse
title: useMouseInElement
category: Elements 元素
names: [useMouseInElement]
summary: 输出鼠标相对元素内部的坐标、元素尺寸与是否在外，用于悬浮跟随效果
---

# `useMouseInElement`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

在 `useMouse` 基础上把全局坐标换算成"相对元素左上角"的坐标，并给出元素自身的位置与尺寸、鼠标是否已移出元素。用于卡片高光跟随、自定义光标、按鼠标位置倾斜的 3D hover 效果。

## 何时使用 / 何时不用

- 用：卡片/按钮需要光斑或倾斜效果跟随鼠标。
- 用：需要判断鼠标是否还在元素内（离开时复位）。
- 用：拖拽/画笔需要元素内相对坐标。
- 不用：只需要全局鼠标位置，用 `useMouse`。
- 不用：纯样式悬浮效果（缩放、变色），CSS `:hover` 足够。
- 不用：需要触摸手势（滑动、长按），改用 `useSwipe`。

## 签名与返回值

```ts
const { elementX, elementY, isOutside, elementWidth, elementHeight } = useMouseInElement(target, options?)
```

| 参数 / 选项             | 类型                             | 说明与默认值                                     |
| ----------------------- | -------------------------------- | ------------------------------------------------ |
| `target`                | `MaybeElementRef`                | 目标元素，未挂载时坐标恒为 0                     |
| `options.handleOutside` | `boolean`                        | 默认 `true`；为 `false` 时鼠标移出后不再更新坐标 |
| `options.window`        | `Window`                         | 目标窗口，默认当前窗口                           |
| `options.type`          | `'page' \| 'client' \| 'screen'` | 坐标系，默认 `'page'`                            |

返回 `elementX` / `elementY`（元素内坐标）、`elementPositionX` / `elementPositionY`（元素在页面中的位置）、`elementWidth` / `elementHeight`、`isOutside`（是否在外）以及透传的 `x` / `y`。均为 `Ref`，随组件卸载自动解绑。

## 使用规范

1. 坐标基于元素布局位置，元素滚动或父容器滚动后需等一帧再读，否则是旧位置。
2. `elementX/Y` 可能为负值或超出宽高（鼠标在边缘时），做百分比计算前先 `clamp` 到 `[0, 宽高]`。
3. 鼠标移动是高频事件，直接用坐标驱动复杂重渲染会掉帧，应写 CSS 变量或用 `refThrottled`。
4. `isOutside` 为 `true` 时坐标不再代表"元素内位置"，要先把视觉效果复位。
5. 元素有 `transform: scale` 时坐标需自行除以缩放比例，组件不感知变换。
6. 多个元素各自监听会产生多份全局 `pointermove`，列表场景应只在容器上监听一次再自行换算。
7. SSR 安全：无鼠标事件时坐标恒为 0，`isOutside` 初始 `true`，不要据此决定首屏样式。
8. 触屏设备没有 hover 过程，效果需要降级或改由点击触发。

## 反例

```ts
// 错误：把坐标直接写进响应式样式并参与复杂布局计算，移动即掉帧
const { elementX, elementY } = useMouseInElement(cardEl)
const style = computed(() => ({ left: `${elementX.value}px` })) // 每帧都触发重排

// 错误：不判 isOutside，鼠标移出后高光停在边缘
```

## 示例

```vue
<script setup lang="ts">
import { useMouseInElement } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'

const cardEl = useTemplateRef<HTMLDivElement>('card')
const { elementX, elementY, isOutside, elementWidth, elementHeight } = useMouseInElement(cardEl)

// clamp 到元素范围内，再换算成百分比
const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max)
const glowStyle = computed(() => {
  if (isOutside.value) return { opacity: '0' }
  const x = clamp(elementX.value, elementWidth.value)
  const y = clamp(elementY.value, elementHeight.value)
  return {
    opacity: '1',
    background: `radial-gradient(160px at ${x}px ${y}px, rgba(255,255,255,.35), transparent)`,
  }
})
</script>

<template>
  <div ref="card" class="card">
    <div class="glow" :style="glowStyle" />
    <slot />
  </div>
</template>

<style scoped>
.card {
  position: relative;
  overflow: hidden;
}
.glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: opacity 0.2s;
}
</style>
```
