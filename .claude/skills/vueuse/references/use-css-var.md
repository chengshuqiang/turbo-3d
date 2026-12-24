---
skill: vueuse
title: useCssVar
category: Browser 浏览器
names: [useCssVar, useStyleTag, useScriptTag, useCssSupports]
summary: 读写 CSS 变量、动态注入样式与脚本标签，并做 CSS 特性检测
---

# `useCssVar` / `useStyleTag` / `useScriptTag` / `useCssSupports`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useCssVar` 把某个 CSS 自定义属性映射成可读可写的 ref，写值即刻生效；`useStyleTag` 注入一段 `<style>`，`useScriptTag` 注入外部 `<script>` 并等待加载完成；`useCssSupports` 检测 `property: value` 是否被支持，用于渐进增强。

## 何时使用 / 何时不用

- 用：主题色、间距需要由 JS 动态计算后写入 CSS 变量。
- 用：需要按条件注入第三方样式片段或按需加载 SDK 脚本。
- 用：想用新 CSS 特性但需要运行时降级判断。
- 不用：静态样式直接写在 SFC 或公共 CSS 文件里，不需要运行时注入。
- 不用：需要读写元素的行内样式，直接操作 `el.style` 更直接。
- 不用：加载 npm 依赖，用打包工具引入即可，不必动态插脚本。

## 签名与返回值

```ts
const color = useCssVar('--brand-color', target?, { observe: true })
const { css, load, unload, isLoaded } = useStyleTag('.a { color: red }', options?)
const { scriptTag, load: loadJs, unload: unloadJs } = useScriptTag(src, onLoaded?, options?)
const supported = useCssSupports('display', 'grid')
```

| 参数 / 选项                    | 类型                        | 说明与默认值                                         |
| ------------------------------ | --------------------------- | ---------------------------------------------------- |
| `prop`                         | `string`                    | CSS 变量名，必须带 `--` 前缀                         |
| `target`                       | `MaybeElementRef \| string` | `useCssVar` 作用元素，默认根元素                     |
| `options.observe`              | `boolean`                   | 是否用 `MutationObserver` 跟随外部改动，默认 `false` |
| `options.id` / `options.media` | `string`                    | `useStyleTag` 的 style 标签 id 与媒体查询            |
| `options.manual`               | `boolean`                   | 为 `true` 时不自动插入，需手动 `load()`              |

`useCssVar` 返回可写 `Ref<string>`；`useStyleTag` / `useScriptTag` 返回 `load()` / `unload()` / `isLoaded`（以及标签 ref）；`useCssSupports` 返回 `Ref<boolean>`。

## 使用规范

1. `useCssVar` 只在客户端有意义，SSR 阶段读到空串，不要用它决定首屏渲染分支。
2. `observe: false` 时，若样式表被外部重写，ref 仍是旧值；主题切换等场景需要开 `observe`。
3. 写入值不带单位也无校验，写 `'12'` 不会自动补 `px`，涉及尺寸时自己拼接。
4. `useStyleTag` / `useScriptTag` 必须保存返回的 `unload`，热更新或组件卸载时调用，否则标签重复插入造成样式叠加。
5. `useScriptTag` 的 `onLoaded` 只在加载成功时回调，失败无回调，需要自行加超时或错误监听。
6. 动态脚本执行顺序不保证，多个脚本有先后依赖时用 `async: false` 或串行 `load()`。
7. CSP 严格的项目需给注入标签传 `nonce`，否则脚本被拦截。
8. SSR 安全：四者都依赖 `document`，只在 `onMounted` 之后或明确的手势回调中调用。

## 反例

```ts
// 错误：不保存 unload，路由来回切换后注入多份 style
useStyleTag('.card { padding: 8px }')

// 错误：写 CSS 变量不带单位，样式失效
const gap = useCssVar('--gap')
gap.value = '12' // 应为 '12px'
```

## 示例

```vue
<script setup lang="ts">
import {
  useCssSupports,
  useCssVar,
  useScriptTag,
  useStyleTag,
  tryOnScopeDispose,
} from '@vueuse/core'
import { useTemplateRef } from 'vue'

const cardEl = useTemplateRef<HTMLElement>('card')
// 读写元素上的 CSS 变量，开启 observe 跟随外部改动
const brandColor = useCssVar('--brand-color', cardEl, { observe: true })
brandColor.value = '#2563eb'

// 注入补充样式，卸载时移除
const { unload } = useStyleTag('.card--highlight { outline: 2px solid var(--brand-color); }', {
  id: 'app-highlight',
})

// 按需加载 SDK，保存卸载函数
const { load, unload: unloadSdk } = useScriptTag('https://cdn.example.com/sdk.js', () => {
  console.log('SDK 就绪')
})

const hasGrid = useCssSupports('display', 'grid')

tryOnScopeDispose(() => {
  unload()
  unloadSdk()
})
</script>

<template>
  <div ref="card" class="card" :class="{ 'card--highlight': !hasGrid }">内容</div>
  <button @click="load()">加载 SDK</button>
</template>
```
