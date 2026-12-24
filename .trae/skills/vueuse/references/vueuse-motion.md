---
skill: vueuse
title: "@vueuse/motion"
category: 扩展包
names: [@vueuse/motion, useMotion, useMotionControls, useSpring, useReducedMotion]
summary: 用 variants 声明式驱动元素动效，并支持弹簧物理与减弱动效偏好适配
---

# `@vueuse/motion` / `useMotion` / `useMotionControls` / `useSpring` / `useReducedMotion`

> VueUse（vueuse）· 分类：扩展包
> 返回目录：[index.md](../index.md)

## 用途

`@vueuse/motion` 把 CSS 动效变成"状态驱动的声明式配置"：给元素绑定 `variants`（如 `initial` / `enter` / `leave`），切换 `variant` 即触发过渡；`useSpring` 提供弹簧物理动画，`useMotionControls` 暴露播放控制，`useReducedMotion` 读取用户的"减少动效"偏好。适合列表进出场、卡片悬停、路由过渡。

## 何时使用 / 何时不用

- 用：需要按状态切换的进出场动画（弹窗、抽屉、列表项）。
- 用：需要弹簧/惯性手感的数值动画。
- 用：需要统一管理 `variants` 并复用。
- 不用：简单的 hover / 显示隐藏，纯 CSS `transition` 更轻更快。
- 不用：需要复杂时间轴编排（多元素串联、滚动联动），用 GSAP 或 CSS 动画库。
- 不用：不能接受额外运行时体积（约十几 KB），用小体积动画方案。

## 签名与返回值

```ts
const { variant, apply, stop } = useMotion(target, variants, options?)
const spring = useSpring(value, options?)
const reduced = useReducedMotion()
```

| 参数 / 选项           | 类型                 | 说明与默认值                                                              |
| --------------------- | -------------------- | ------------------------------------------------------------------------- |
| `target`              | `MaybeElementRef`    | 动画目标元素                                                              |
| `variants`            | `Variants`           | 状态到样式的映射，如 `{ initial: { opacity: 0 }, enter: { opacity: 1 } }` |
| `options.initial`     | `string \| Variants` | 初始状态名，默认 `'initial'`                                              |
| `options.visibleOnce` | `boolean`            | 是否进入视口才播放（配合内置指令）                                        |
| `useReducedMotion()`  | 无参                 | 返回 `Ref<boolean>`，`true` 表示用户偏好减少动效                          |

`useMotion` 返回 `variant`（`Ref<string>`，写入即切换动画）、`apply()` / `stop()` 等；`useSpring` 返回可读写 ref；具体导出字段以安装版本为准。插件通常需 `app.use(MotionPlugin)` 注册。

## 使用规范

1. 必须安装 `@vueuse/motion` 并注册插件（或使用其组件/指令形式），只导 composable 不会生效。
2. 尊重 `useReducedMotion`：为 `true` 时直接跳到终态，不要播放位移与缩放，这是无障碍硬要求。
3. 动画属性应使用可合成的 `transform` / `opacity`，避免 `width` / `top` 造成重排。
4. 元素用 `v-if` 控制时，离场动画需要延迟卸载（`<Transition>` 或先播动画再置空），否则元素立即消失看不到动画。
5. 大量列表项同时动画会掉帧，用 `delay` 错峰或限制同时动画数量。
6. 切换 `variant` 是幂等的：重复写入同一状态名不会重复播放，需要重播先切回初始态。
7. SSR 安全：动画依赖 DOM 与 `requestAnimationFrame`，首屏应输出初始态样式，避免水合后跳动。
8. 热更新时旧的 motion 实例可能残留，`stop()` 应在作用域销毁时调用。

## 反例

```ts
// 错误：用户已开启"减少动效"，仍然播放位移动画
const { variant } = useMotion(el, { initial: { x: -40, opacity: 0 }, enter: { x: 0, opacity: 1 } })
variant.value = 'enter'

// 错误：用 v-if 直接卸载，离场动画永远看不到
```

## 示例

```vue
<script setup lang="ts">
import { useMotion, useReducedMotion } from '@vueuse/motion'
import { computed, useTemplateRef, watch } from 'vue'

const open = defineModel<boolean>({ default: false })
const panelEl = useTemplateRef<HTMLElement>('panel')

// 用户偏好减少动效时，只做透明度或直接切换
const reduced = useReducedMotion()
const variants = computed(() => ({
  initial: { opacity: 0, y: reduced.value ? 0 : 24, scale: reduced.value ? 1 : 0.98 },
  enter: { opacity: 1, y: 0, scale: 1, transition: { duration: reduced.value ? 0 : 240 } },
}))

const { variant } = useMotion(panelEl, variants.value, { initial: 'initial' })

// 由外部状态驱动动画
watch(
  open,
  (v) => {
    variant.value = v ? 'enter' : 'initial'
  },
  { immediate: true },
)
</script>

<template>
  <div v-show="open" ref="panel" class="panel">
    <slot />
  </div>
</template>
```
