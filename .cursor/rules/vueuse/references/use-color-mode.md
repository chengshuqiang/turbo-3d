---
skill: vueuse
title: useColorMode
category: Browser 浏览器
names: [useColorMode, useDark, usePreferredDark]
summary: 管理浅色、深色与跟随系统的主题状态，含持久化与 DOM 属性同步
---

# `useColorMode` / `useDark` / `usePreferredDark`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useColorMode` 返回 `'light' | 'dark' | 'auto'` 三态主题，写入后自动持久化并同步到 `<html>` 的 `class` 或 `data-*` 属性，`auto` 时跟随系统。`useDark` 是它的布尔简化版，`usePreferredDark` 只读系统偏好。

## 何时使用 / 何时不用

- 用：站点需要"浅色 / 深色 / 跟随系统"三档切换。
- 用：需要把主题写到 `html` 上让 CSS 变量生效。
- 用：只需要知道系统当前偏好，用 `usePreferredDark`。
- 不用：主题由服务端或用户账号配置决定、且禁止本地覆盖，别用它写 `localStorage`。
- 不用：需要多主题（如品牌色切换）或精细 Token 管理，自己写 store 更可控。
- 不用：只需要 CSS `prefers-color-scheme` 生效，纯 CSS 即可，无需 JS。

## 签名与返回值

```ts
const mode = useColorMode(options?)        // Ref<'light'|'dark'|'auto'>
const isDark = useDark(options?)           // Ref<boolean>
const prefersDark = usePreferredDark()     // Ref<boolean>
```

| 参数 / 选项            | 类型                                  | 说明与默认值                                              |
| ---------------------- | ------------------------------------- | --------------------------------------------------------- |
| `options.selector`     | `string`                              | 目标元素选择器，默认 `'html'`                             |
| `options.attribute`    | `string`                              | 写入的属性名，默认 `'class'`；可改为 `'data-theme'`       |
| `options.modes`        | `{ dark: string[]; light: string[] }` | 自定义暗/亮对应的 class 名，默认 `['dark']` / `['light']` |
| `options.storageKey`   | `string`                              | 持久化键，默认 `'vueuse-color-scheme'`                    |
| `options.initialValue` | `'auto' \| 'light' \| 'dark'`         | 默认 `'auto'`，SSR 首屏用                                 |
| `options.emitAuto`     | `boolean`                             | `false` 时 `useDark` 不把 `auto` 暴露为中间态             |

返回值均为 `Ref`，`useColorMode` 还挂 `store`；`useDark` 为 `Ref<boolean>`。写入即同步 DOM 与存储，无需手动清理。

## 使用规范

1. SSR 首屏闪烁：服务端不知道用户偏好，必须在 `<head>` 内用内联脚本先按存储值设置 class，否则会白屏闪一下再变暗。
2. 不要与自己的主题 store 双写同一属性/存储键，两边互相覆盖会持续闪烁。
3. `attribute: 'data-theme'` 时 CSS 要写 `[data-theme='dark']`，与 `class` 方案不能混用。
4. 主题变化常伴随图表/编辑器组件重建，切换后需触发对应库的 `setTheme`。
5. `useDark` 会把 `auto` 折叠成布尔值，需要展示三态选择器时用 `useColorMode`。
6. 首次渲染前不要读 `mode.value` 做分支判断（服务端为 `auto`），统一交给 `<html>` 属性驱动样式。
7. `initialValue` 只影响尚未持久化的首次访问，别拿它做"强制暗色"开关。
8. 多标签页同步依赖 `localStorage` 变更事件，`storageKey` 必须唯一，避免与其他配置冲突。

## 反例

```ts
// 错误：双写主题，自己又存一份并改 class
const isDark = useDark()
watch(isDark, (v) => localStorage.setItem('theme', v ? 'dark' : 'light'))

// 错误：只在客户端设置主题，首屏白闪
// index.html 缺少提前设置 class 的内联脚本
```

## 示例

```vue
<script setup lang="ts">
import { useColorMode } from '@vueuse/core'

// 三态主题：light / dark / auto，自动持久化并写 html[data-theme]
const mode = useColorMode({
  attribute: 'data-theme',
  modes: { dark: 'dark', light: 'light' },
  storageKey: 'app:color-mode',
  initialValue: 'auto',
})

// 循环切换三态
const order = ['light', 'dark', 'auto'] as const
function next() {
  const i = order.indexOf(mode.value)
  mode.value = order[(i + 1) % order.length]
}
</script>

<template>
  <button @click="next">当前主题：{{ mode }}</button>
</template>
```

```css
/* 与 attribute: 'data-theme' 对应 */
:root {
  --bg: #fff;
  --fg: #111;
}
[data-theme='dark'] {
  --bg: #111;
  --fg: #eee;
}
```
