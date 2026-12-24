---
skill: vueuse
title: useMouse
category: Sensors 传感器 / 输入
names: [useMouse, useMousePressed, usePointer]
summary: 读取全局鼠标坐标、按键按下状态与指针压力等属性，输出响应式数据
---

# `useMouse` / `useMousePressed` / `usePointer`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useMouse` 输出全局鼠标坐标与来源类型（鼠标/触摸/笔），`useMousePressed` 输出是否按下并区分输入来源与拖拽，`usePointer` 额外提供压力、指针类型、是否主指针。用于自定义光标、拖拽起止判断、手写笔压感画板。

## 何时使用 / 何时不用

- 用：需要全局跟踪鼠标位置做视差、光斑、自定义光标。
- 用：需要判断"按下/松开"实现拖拽、框选。
- 用：需要笔压感（`pressure`）做画板。
- 不用：元素内的相对坐标，用 `useMouseInElement`。
- 不用：只需要点击事件，模板 `@click` / `@pointerdown` 足够。
- 不用：移动端手势（滑动、捏合），改用 `useSwipe` 或手势库。

## 签名与返回值

```ts
const { x, y, sourceType } = useMouse(options?)
const { pressed, sourceType: pressSource } = useMousePressed(options?)
const { x: px, y: py, pressure, pointerType } = usePointer(options?)
```

| 参数 / 选项                | 类型                                           | 说明与默认值                                          |
| -------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| `options.type`             | `'page' \| 'client' \| 'movement' \| 'screen'` | `useMouse` 坐标系，默认 `'page'`                      |
| `options.touch`            | `boolean`                                      | 是否同时监听触摸事件，默认 `true`                     |
| `options.resetOnTouchEnds` | `boolean`                                      | 触摸结束时是否复位坐标，默认 `false`                  |
| `options.target`           | `MaybeElementRef \| Window`                    | 监听目标，默认 `window`；`useMousePressed` 可限定元素 |

返回 `x` / `y`（`Ref<number>`）、`sourceType`（`'mouse' | 'touch' | 'pen' | null`）、`pressed`（`Ref<boolean>`）、`pressure`（`Ref<number>`）等，事件监听随组件卸载自动解绑。

## 使用规范

1. 默认在 `window` 上监听 `pointermove`，页面上的每个实例都会收到事件，组件多时合并到一个实例更省。
2. 坐标更新极其频繁，不要直接驱动复杂 `computed` 或列表渲染，改用 CSS 变量、`transform` 或 `refThrottled`。
3. `type: 'page'` 含滚动偏移，`'client'` 不含；固定定位元素要用 `'client'`，否则滚动后偏移。
4. `useMousePressed` 默认 `target` 为 `window`，只关心某元素时传入 `ref`，避免全局误判。
5. 触摸设备上 `pressed` 语义与鼠标不同，`sourceType` 必须一起判断，否则会把滑动当成按下。
6. 指针按压状态在切换窗口/失去焦点时可能残留，配合 `blur` 事件复位。
7. SSR 安全：无鼠标事件，坐标恒为 0、`pressed` 恒为 `false`，不要据此渲染首屏差异内容。
8. 用 `usePointer` 读 `pressure` 时注意鼠标通常恒为 0.5，只有笔才有真实压感。

## 反例

```ts
// 错误：坐标直接进入 computed 并驱动大量 DOM，鼠标一动就掉帧
const { x, y } = useMouse()
const style = computed(() => ({ left: `${x.value}px`, top: `${y.value}px` }))

// 错误：把触摸滑动也当作"按下"
const { pressed } = useMousePressed() // 移动端滑动时同样为 true
```

## 示例

```vue
<script setup lang="ts">
import { useMouse, useMousePressed } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'

// 固定定位的浮标用 client 坐标系，避免滚动偏移
const { x, y } = useMouse({ type: 'client' })

// 只监听画布区域内的按下状态
const canvasEl = useTemplateRef<HTMLCanvasElement>('canvas')
const { pressed, sourceType } = useMousePressed({ target: canvasEl })

// 用节流后的值写样式，避免每帧重排
const cursorStyle = computed(() => ({
  transform: `translate3d(${x.value}px, ${y.value}px, 0)`,
  opacity: sourceType.value === 'touch' ? '0' : '1', // 触摸端不显示光标
}))

const cursorClass = computed(() => (pressed.value ? 'cursor cursor--active' : 'cursor'))
</script>

<template>
  <canvas ref="canvas" class="canvas" />
  <div :class="cursorClass" :style="cursorStyle" />
</template>

<style scoped>
.cursor {
  position: fixed;
  pointer-events: none;
  width: 16px;
  height: 16px;
}
.cursor--active {
  transform-origin: center;
  scale: 1.4;
}
</style>
```
