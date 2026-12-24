---
skill: vueuse
title: useTween
category: Animation 动画 / 定时
names: [useTween]
summary: 生成 0 到 1 的补间进度值，用缓动函数驱动自定义动画与骨架过渡
---

# `useTween`

> VueUse（vueuse）· 分类：Animation 动画 / 定时
> 返回目录：[index.md](../index.md)

## 用途

返回一个在 `0` 到 `1` 之间变化的进度 ref，按给定缓动函数与时长推进。它把「时间驱动的进度」抽象出来，供你自己插值到任意属性：骨架屏的宽度、环形进度、抽屉位移、渐变透明度。需要「从 A 值补间到 B 值」时用 `useTransition`，`useTween` 只负责进度本身。

## 何时使用 / 何时不用

- 用：需要把一个 0~1 进度映射到多个属性（位置 + 透明度 + 缩放）。
- 用：动画的起止值不确定，需要按实时状态计算。
- 用：骨架屏、加载条这类无具体数值、只要节奏感的过渡。
- 不用：单个数值的补间，用 `useTransition(source, { duration })` 更直接。
- 不用：纯 CSS 能表达的过渡（`transition`、`@keyframes`），交给 CSS 性能更好。
- 不用：需要按帧精确控制的自定义动画，用 `useRafFn` 自己写。

## 签名与返回值

```ts
const progress = useTween(easing?, options?)
```

| 参数 / 选项        | 类型             | 说明与默认值                                                            |
| ------------------ | ---------------- | ----------------------------------------------------------------------- |
| `easing`           | 缓动函数或预设名 | 默认线性；预设名如 `easeInOutQuad` 等，具体可用值以安装版本类型声明为准 |
| `options.duration` | `number`         | 动画时长（毫秒）                                                        |
| `options.delay`    | `number`         | 延迟启动时间（毫秒）                                                    |
| 返回值             | `Ref<number>`    | 进度值，从 `0` 递增到 `1`                                               |

进度到达 `1` 后停止推进；改变 `duration` 等选项会重新开始计时。

## 使用规范

1. 进度是只读语义的值，不要手动赋值；需要重新播放时改变依赖的选项或重建 composable。
2. 用 `computed` 把进度插值到样式，不要在模板里写 `progress * 100` 这类算术，插值逻辑集中在一处便于调参。
3. `duration` 用毫秒，与 CSS `transition` 的时间单位不同，混写时会差 1000 倍，这是最常见的「动画瞬间完成」原因。
4. 依赖 `prefers-reduced-motion` 的用户要降级：检测到减少动效偏好时直接返回终态，不做补间。
5. 动画期间避免触发大量重排：只动 `transform` / `opacity` 这类合成属性，不要动 `width` / `top`。
6. 组件卸载后进度自动停止，无需手动清理；但由它派生的定时器、请求要自己收尾。

## 反例

```ts
// 错误：duration 传成秒，动画 0.3 毫秒就结束
const progress = useTween(easing, { duration: 0.3 })

// 错误：手动给进度赋值，下一帧又被内部计时覆盖，画面抖动
progress.value = 0.5
```

## 示例

```ts
import { useTween } from '@vueuse/core'
import { computed } from 'vue'

// 600ms 的缓出进度，用于骨架屏到真实内容的过渡
const progress = useTween('easeOutQuad', { duration: 600 })

// 把同一个进度映射到多个属性，集中在这里调参
const skeletonStyle = computed(() => ({
  opacity: 1 - progress.value,
  transform: `scale(${1 - progress.value * 0.04})`,
}))

const contentStyle = computed(() => ({
  opacity: progress.value,
  transform: `translateY(${(1 - progress.value) * 8}px)`,
}))
```

```vue
<template>
  <div class="card">
    <div v-if="progress < 1" class="card__skeleton" :style="skeletonStyle" />
    <div class="card__content" :style="contentStyle">真实内容</div>
  </div>
</template>
```
