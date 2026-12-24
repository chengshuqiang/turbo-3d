---
skill: vueuse
title: useFullscreen
category: Browser 浏览器
names: [useFullscreen, useTextDirection]
summary: 控制元素进入或退出全屏并暴露状态，同时可设置文档文本方向
---

# `useFullscreen` / `useTextDirection`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useFullscreen` 把元素或整页切到全屏，返回 `isFullscreen`、`enter()` / `exit()` / `toggle()`，并区分浏览器全屏与"伪全屏"（不支持时的降级）。`useTextDirection` 读写 `<html dir>`，用于阿拉伯语等 RTL 语系的布局切换。

## 何时使用 / 何时不用

- 用：视频播放器、演示文稿、看板大屏需要全屏。
- 用：代码编辑器/图表需要沉浸式查看。
- 用：多语言站点需要切换 LTR / RTL。
- 不用：只需要隐藏浏览器地址栏，移动端全屏受系统限制，做不到。
- 不用：只需要铺满可视区，用 CSS `100vw/100vh` 或 `position: fixed`。
- 不用：需要画中画播放，用原生 `requestPictureInPicture`。

## 签名与返回值

```ts
const { isFullscreen, isSupported, enter, exit, toggle } = useFullscreen(target?)
const { direction } = useTextDirection({ selector: 'html' })
```

| 参数 / 选项                          | 类型                       | 说明与默认值                     |
| ------------------------------------ | -------------------------- | -------------------------------- |
| `target`                             | `MaybeElementRef`          | 要全屏的元素，省略时全屏整个页面 |
| `options.document`                   | `Document`                 | 目标文档，多窗口场景可指定       |
| `useTextDirection` 的 `selector`     | `string`                   | 作用元素，默认 `'html'`          |
| `useTextDirection` 的 `initialValue` | `'ltr' \| 'rtl' \| 'auto'` | 默认 `'ltr'`                     |

`useFullscreen` 返回 `isFullscreen` / `isSupported`（`Ref`）与 `enter()` / `exit()` / `toggle()`（返回 Promise）；`useTextDirection` 返回可写 `Ref<'ltr' | 'rtl' | 'auto'>`。全屏状态会跟随用户按 Esc 退出而同步。

## 使用规范

1. 全屏必须由用户手势（点击）触发，在 `onMounted` 或请求回调里自动调用会被浏览器拦截。
2. iOS Safari 不支持元素级全屏（仅视频），必须判断 `isSupported` 并给出替代交互。
3. 用户按 Esc 退出时状态会自动更新，不要自己再维护一份全屏标记，否则按钮文案错乱。
4. 全屏中的元素若被 `v-if` 移除，浏览器会自动退出全屏，状态随之变化，注意清理依赖。
5. 全屏后容器尺寸变化不会触发 `resize`（视口尺寸未变），需要监听 `fullscreenchange` 或 `useElementSize`。
6. `useTextDirection` 会修改 `<html dir>`，与样式表中的 `direction` 硬编码冲突时以属性优先，注意排查。
7. SSR 安全：`dir` 属性最好由服务端按语言直接输出，客户端再切换会造成首屏跳动。
8. 全屏元素内避免 `position: fixed` 布局，行为与常规文档流不同。

## 反例

```ts
// 错误：自动全屏，被浏览器拦截且无任何反馈
onMounted(() => enter())

// 错误：自己维护全屏标记，用户按 Esc 后按钮状态错乱
const myFlag = ref(false)
async function onToggle() {
  await enter()
  myFlag.value = true
}
```

## 示例

```vue
<script setup lang="ts">
import { useFullscreen, useTextDirection } from '@vueuse/core'
import { ref, useTemplateRef, watch } from 'vue'

const playerEl = useTemplateRef<HTMLDivElement>('player')
const { isFullscreen, isSupported, enter, exit, toggle } = useFullscreen(playerEl)

// 由点击触发；不支持时退回"铺满"样式
async function onFullscreenClick() {
  if (!isSupported.value) {
    playerEl.value?.classList.toggle('pseudo-fullscreen')
    return
  }
  await toggle()
}

// 多语言：按当前语言设置文本方向
const language = ref<'zh-CN' | 'ar-SA'>('zh-CN')
const { direction } = useTextDirection({ initialValue: 'ltr' })
watch(language, (lang) => {
  direction.value = lang === 'ar-SA' ? 'rtl' : 'ltr'
})
</script>

<template>
  <div ref="player" class="player" :class="{ 'is-fullscreen': isFullscreen }">
    <slot />
    <button @click="onFullscreenClick">
      {{ isFullscreen ? '退出全屏' : '全屏查看' }}
    </button>
  </div>
</template>
```
