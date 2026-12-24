---
skill: vueuse
title: useElementVisibility
category: Elements 元素
names: [useElementVisibility, useIntersectionObserver]
summary: 判断元素是否进入视口，用于曝光埋点、懒加载与滚动到可视区才加载
---

# `useElementVisibility` / `useIntersectionObserver`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`useElementVisibility` 给出元素当前是否在视口内（布尔值），`useIntersectionObserver` 是底层版本，回调里拿到 `IntersectionObserverEntry` 数组，可读 `isIntersecting` 与 `intersectionRatio`。用于曝光埋点、图片懒加载、滚动到可见才初始化重组件、返回顶部按钮显隐。

## 何时使用 / 何时不用

- 用：列表卡片曝光上报，进入视口才算一次曝光。
- 用：图片/图表懒加载，滚动到附近再请求。
- 用：滚动到顶部才显示"回到顶部"按钮。
- 不用：需要精确可见比例与自定义 root，直接写原生 `IntersectionObserver` 也可，但 VueUse 版本已覆盖。
- 不用：需要元素尺寸变化而非可见性，改用 `useElementSize` / `useResizeObserver`。
- 不用：需要滚动位置数值，改用 `useScroll`。

## 签名与返回值

```ts
const visible = useElementVisibility(target, options?)
const { stop, isActive } = useIntersectionObserver(target, callback, options?)
```

| 参数 / 选项          | 类型                                   | 说明与默认值                          |
| -------------------- | -------------------------------------- | ------------------------------------- |
| `target`             | `MaybeElementRef \| MaybeElementRef[]` | 观察目标，支持多个                    |
| `options.threshold`  | `number \| number[]`                   | 触发阈值，默认 `0`；曝光常用 `0.5`    |
| `options.root`       | `MaybeElementRef`                      | 滚动容器，默认视口                    |
| `options.rootMargin` | `string`                               | 外扩边界，如 `'200px'` 用于提前预加载 |
| `options.immediate`  | `boolean`                              | 是否创建即观察，默认 `true`           |

`useElementVisibility` 返回 `Ref<boolean>`；`useIntersectionObserver` 返回 `{ isSupported, isActive, pause, resume, stop }`，回调参数为 `entries` 数组。

## 使用规范

1. 一次即止的曝光必须在回调内调用 `stop()`，否则每次滚动进出都会重复上报。
2. 回调参数是数组，取第一项 `entries[0]` 并判空，多目标观察时逐项处理。
3. `threshold: 0` 只要一个像素可见就触发，曝光口径需要 50% 可见时必须显式传 `0.5`。
4. 预加载/懒加载用 `rootMargin: '200px'` 提前触发，避免滚动到边界才白屏。
5. 元素被 `v-if` 移除后观察即失效，重新挂载需要重建（`ref` 变化会自动重新观察，前提是传 ref）。
6. SSR 安全：服务端无 `IntersectionObserver`，`visible` 初值为 `false`，首屏不要只靠它决定是否渲染内容。
7. 弹窗内滚动容器必须通过 `root` 指定，否则以视口为准导致判定错误。
8. 上报前用 `isIntersecting` 过滤，离开视口的回调也会触发。

## 反例

```ts
// 错误：不 stop，滚动来回会重复上报几十次
useIntersectionObserver(bannerEl, ([entry]) => {
  if (entry?.isIntersecting) api.report('banner:view')
})

// 错误：阈值 0 就当作"完全可见"
const visible = useElementVisibility(el) // 1px 可见即为 true
```

## 示例

```vue
<script setup lang="ts">
import { useElementVisibility, useIntersectionObserver } from '@vueuse/core'
import { ref, useTemplateRef } from 'vue'

const cardEl = useTemplateRef<HTMLElement>('card')
const loaded = ref(false)

// 懒加载：提前 200px 触发，加载一次后停止观察
const { stop } = useIntersectionObserver(
  cardEl,
  ([entry]) => {
    if (!entry?.isIntersecting) return
    loaded.value = true
    api.reportExposure('card:view') // 曝光只上报一次
    stop()
  },
  { threshold: 0.5, rootMargin: '200px' },
)

// 弹层内滚动需指定 root，否则以视口判断
const listEl = useTemplateRef<HTMLElement>('list')
const rowVisible = useElementVisibility(useTemplateRef('row'), { root: listEl })
</script>

<template>
  <section ref="card">
    <img v-if="loaded" src="/cover.webp" alt="封面" />
    <div v-else class="skeleton" />
  </section>
</template>
```
