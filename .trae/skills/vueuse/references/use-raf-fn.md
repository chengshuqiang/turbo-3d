---
skill: vueuse
title: useRafFn
category: Animation 动画 / 定时
names: [useRafFn, useTransition, useAnimate]
summary: 逐帧驱动动画、对数值做补间过渡，或用 Web Animations API 控制关键帧
---

# `useRafFn` / `useTransition` / `useAnimate`

> VueUse（vueuse）· 分类：Animation 动画 / 定时
> 返回目录：[index.md](../index.md)

## 用途

`useRafFn` 在 `requestAnimationFrame` 里循环执行回调并给出时间戳，用于自绘动画、物理效果；`useTransition` 把数值变化补间成平滑过渡（进度条、计数器）；`useAnimate` 封装 Web Animations API，返回 `play` / `pause` / `finish` 等控制方法。三者都要求可暂停、可释放。

## 何时使用 / 何时不用

- 用：Canvas/WebGL 每帧重绘。
- 用：数值需要缓动过渡而不是瞬间跳变。
- 用：关键帧动画需要 JS 控制播放状态。
- 不用：纯 CSS 能表达的过渡与动画，用 CSS `transition` / `@keyframes`，性能更好。
- 不用：需要时间轴编排与复杂序列，用 GSAP 等动画库。
- 不用：只需要延时或定时执行，用 `useTimeoutFn` / `useIntervalFn`。

## 签名与返回值

```ts
const { isActive, pause, resume } = useRafFn(({ timestamp }) => {})
const output = useTransition(source, { duration: 500, transition: (t) => t })
const { play, pause: pauseAnim, finish, cancel } = useAnimate(target, keyframes, options?)
```

| 参数 / 选项                                          | 类型                       | 说明与默认值                            |
| ---------------------------------------------------- | -------------------------- | --------------------------------------- |
| `useRafFn` 的 `options.immediate`                    | `boolean`                  | 默认 `true`；为 `false` 时需 `resume()` |
| `options.fpsLimit`                                   | `number`                   | 限制最大帧率，默认不限                  |
| `useTransition` 的 `duration` / `transition`         | `number` / `(t) => number` | 时长毫秒与缓动函数，默认无缓动          |
| `useAnimate` 的 `duration` / `easing` / `iterations` | —                          | 透传给 Web Animations API               |

`useRafFn` 返回 `isActive` / `pause` / `resume`；`useTransition` 返回可读响应式值（附带 `transition` / `stop`，具体字段以安装版本为准）；`useAnimate` 返回播放控制方法与 `isSupported`。

## 使用规范

1. `useRafFn` 的循环会一直跑，必须在组件卸载或用完时 `pause()`，否则持续占用主线程与电量。
2. 回调里拿到的是时间戳而不是固定步长，动画计算要用时间差而非帧数累加，才能在高低刷屏设备上一致。
3. 页面隐藏时浏览器会暂停 rAF，恢复时可能出现大幅跳跃，需按时间差做钳制（单帧最大 32ms）。
4. `useTransition` 只做数值补间，不要在过渡中再触发新的源变更，会造成目标反复重置。
5. `useAnimate` 需要 `isSupported` 判断；不支持时退回 CSS 类名切换，保证功能可用。
6. 大量元素各自 `useTransition` 会产生大量 `computed`，列表场景合并到一次动画或改 CSS 变量。
7. SSR 安全：三者都依赖浏览器动画 API，服务端渲染时要输出静态终态，不能输出中间值。
8. 尊重 `prefers-reduced-motion`：用 `usePreferredReducedMotion` 判断后直接跳到终态。

## 反例

```ts
// 错误：按帧数累加位置，120Hz 屏幕上的速度是 60Hz 的两倍
let x = 0
useRafFn(() => {
  x += 1
})

// 错误：动画循环不暂停，页面切走后仍在消耗
useRafFn(render) // 缺少 pause()
```

## 示例

```vue
<script setup lang="ts">
import { usePreferredReducedMotion, useRafFn, useTransition } from '@vueuse/core'
import { computed, ref } from 'vue'

// 数值补间：目标值变化时平滑过渡到新值
const target = ref(0)
const smooth = useTransition(target, {
  duration: 400,
  transition: [0.25, 0.1, 0.25, 1], // ease
})

// 逐帧动画：按时间差推进，保证不同刷新率下速度一致
const progress = ref(0)
const running = ref(false)
let last = 0
const { pause, resume } = useRafFn(
  ({ timestamp }) => {
    if (!last) last = timestamp
    const delta = Math.min(timestamp - last, 32) // 钳制跳变
    last = timestamp
    progress.value = Math.min(100, progress.value + delta / 20)
    if (progress.value >= 100) {
      running.value = false
      pause() // 用完立即停，避免常驻
    }
  },
  { immediate: false },
)

function start() {
  last = 0
  progress.value = 0
  running.value = true
  resume()
}

// 尊重"减少动效"偏好：直接跳到终态
const reduced = usePreferredReducedMotion()
const width = computed(() => (reduced.value === 'reduce' ? target.value : smooth.value))
</script>

<template>
  <div class="bar" :style="{ width: `${progress}%` }" />
  <div class="bar" :style="{ width: `${width}%` }" />
  <button :disabled="running" @click="start">开始</button>
</template>
```
