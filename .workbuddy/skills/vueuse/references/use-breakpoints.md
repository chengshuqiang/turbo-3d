---
skill: vueuse
title: useBreakpoints
category: Browser 浏览器
names: [useBreakpoints, useMediaQuery]
summary: 用媒体查询实现响应式断点判断，支持大于、小于、区间与当前断点名称
---

# `useBreakpoints` / `useMediaQuery`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useBreakpoints` 把一组断点配置转成 `greater('md')` / `smaller('lg')` / `between('sm', 'md')` 这样的判断函数，并给出 `active()` 当前命中的断点名，用于按视口宽度切换布局与组件。`useMediaQuery` 是单条件版本，直接传入任意媒体查询字符串。

## 何时使用 / 何时不用

- 用：同一套断点需要在多处复用（布局、侧边栏、栅格列数）。
- 用：需要拿到当前断点名做埋点或日志。
- 用：临时单条件查询（`prefers-reduced-motion`、横竖屏）用 `useMediaQuery`。
- 不用：纯样式层面的适配，CSS 媒体查询更高效，不必走 JS。
- 不用：需要用容器宽度而非视口宽度，改用 `useElementSize` 或 CSS 容器查询。
- 不用：需要读取具体像素宽度做计算，改用 `useWindowSize`。

## 签名与返回值

```ts
const bp = useBreakpoints({ sm: 640, md: 768, lg: 1024 })
const isDesktop = bp.greater('md') // ComputedRef<boolean>
const isMd = useMediaQuery('(min-width: 768px)')
```

| 参数 / 选项        | 类型                                 | 说明与默认值                                           |
| ------------------ | ------------------------------------ | ------------------------------------------------------ |
| `breakpoints`      | `Record<string, number> \| string[]` | 断点表；传数组时按 `breakpoints.tailwind` 等预设名解析 |
| `options.strategy` | `'min-width' \| 'max-width'`         | 默认 `'min-width'`（移动优先）                         |
| `query`            | `string`                             | `useMediaQuery` 的媒体查询串，必须合法且带单位         |

`useBreakpoints` 返回对象：`greater` / `smaller` / `between` / `isGreater` / `isSmaller` / `isInBetween` 均返回布尔类响应式值，`active()` 返回当前断点名数组，`current()` 返回回调形式的结果。`useMediaQuery` 返回 `Ref<boolean>`。

## 使用规范

1. SSR 安全：服务端无 `matchMedia`，初始值为 `false`，首屏用它决定渲染结构会造成水合不一致，需配 `useMounted` 或占位骨架。
2. 断点值必须与项目 CSS 变量保持一致，两处硬编码会导致"样式切了、逻辑没切"。
3. 优先用 CSS 做布局切换，JS 只处理"要不要渲染/加载某组件"这类无法用 CSS 表达的逻辑。
4. `greater('md')` 的边界与 `min-width: 768px` 一致；使用 `strategy: 'max-width'` 时语义反过来，团队内要统一。
5. 每个 `greater()` 都会创建一个 `matchMedia` 监听，组件内不要在高频函数里反复调用，提到顶部一次。
6. 断点变化时挂载/销毁组件会丢失内部状态，需要保留时用 `v-show` 或把状态提升到父级。
7. `useMediaQuery` 的查询串拼错不会抛错，只返回 `false`，改动后要在浏览器里实际验证。
8. 组件外使用时用 `effectScope()` 管理，否则 `matchMedia` 监听常驻。

## 反例

```ts
// 错误：在渲染函数里每次调用都新建监听
const isPc = computed(() => useBreakpoints({ md: 768 }).greater('md'))

// 错误：用断点结果决定首屏 DOM，SSR 与客户端不一致
const showSidebar = useBreakpoints({ md: 768 }).greater('md') // 服务端 false，客户端 true
```

## 示例

```vue
<script setup lang="ts">
import { useBreakpoints, useMediaQuery } from '@vueuse/core'
import { computed } from 'vue'

// 断点与设计规范保持一致，集中定义一次
const breakpoints = useBreakpoints({ sm: 640, md: 768, lg: 1024, xl: 1280 })

const isMobile = breakpoints.smaller('md')
const isDesktop = breakpoints.greater('lg')
const isTablet = breakpoints.between('md', 'lg') // [md, lg)

const currentBreakpoint = computed(() => breakpoints.active()[0] ?? 'xs')

const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

// 只有"是否加载重组件"这类无法用 CSS 表达的判断才走 JS
const showChart = computed(() => isDesktop.value)
</script>

<template>
  <div :class="['layout', `layout--${currentBreakpoint}`]">
    <aside v-show="!isMobile">侧边栏</aside>
    <main>
      <Chart v-if="showChart && !prefersReducedMotion" />
      <TabletNotice v-if="isTablet" />
    </main>
  </div>
</template>
```
