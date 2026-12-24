---
skill: vueuse
title: usePreferredLanguages
category: Browser 浏览器
names: [usePreferredLanguages, usePreferredContrast]
summary: 读取浏览器的语言偏好列表与对比度偏好，用于默认语言与可访问性适配
---

# `usePreferredLanguages` / `usePreferredContrast`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`usePreferredLanguages` 返回 `navigator.languages` 的响应式数组（按优先级排序），用于首次访问时猜测界面语言；`usePreferredContrast` 返回 `prefers-contrast` 的偏好值（`more` / `less` / `no-preference`），用于自动切换高对比主题。

## 何时使用 / 何时不用

- 用：没登录、没有语言配置的游客，需要按浏览器语言初始化界面。
- 用：需要给多语言顺序做加权匹配（`zh-CN` 优先于 `en`）。
- 用：需要跟随系统"高对比"偏好切换主题。
- 不用：用户已显式选择语言，以用户配置为准，不要再被浏览器偏好覆盖。
- 不用：SSR 首屏需要确定语言，服务端读不到浏览器偏好，必须由 URL 或 Accept-Language 决定。
- 不用：只需要"是否深色"，用 `usePreferredDark`。

## 签名与返回值

```ts
const languages = usePreferredLanguages() // Ref<string[]>
const contrast = usePreferredContrast() // Ref<'more'|'less'|'no-preference'|'custom'>
```

| 参数 / 选项 | 类型                                                   | 说明与默认值                                          |
| ----------- | ------------------------------------------------------ | ----------------------------------------------------- |
| `languages` | `Ref<string[]>`                                        | 如 `['zh-CN', 'zh', 'en-US', 'en']`，随浏览器设置变化 |
| `contrast`  | `Ref<'more' \| 'less' \| 'no-preference' \| 'custom'>` | 默认 `'no-preference'`                                |
| 位置参数    | 无                                                     | 两者均无需传参                                        |

返回值均可直接用于 `computed`；`usePreferredContrast` 通过 `matchMedia` 监听，随组件卸载自动移除。

## 使用规范

1. 语言值可能是 `zh-CN`、`zh`、`zh-Hans-CN` 等多种形式，必须做前缀匹配而不是全等比较。
2. 猜测语言只用于"首次访问"的默认值，用户手动切换后要写入 `useStorage` 并以此为准。
3. 服务端与客户端语言不一致会导致水合差异，首屏文案应由 SSR 依据请求头决定。
4. 语言列表变化会触发整页文案切换，组件内不要用 `watch` 做重活（如重新请求全部数据）。
5. `usePreferredContrast` 的 `custom` 是较新取值，样式分支要给它兜底，不要落到空白分支。
6. 浏览器支持差异较大（Safari 对 `prefers-contrast` 支持有限），高对比主题必须保留手动开关。
7. SSR 安全：二者都依赖 `navigator` / `matchMedia`，服务端返回默认值，不要在首屏渲染分支中使用。
8. 不要用它替代 i18n 框架的语言解析，它只提供偏好列表，不负责加载词典。

## 反例

```ts
// 错误：全等比较，'zh-CN' 与 'zh' 匹配不上导致回退英文
const isZh = usePreferredLanguages().value.includes('zh')

// 错误：用户在页面上选了语言，却被浏览器偏好覆盖
watch(usePreferredLanguages(), (langs) => setLocale(langs[0]))
```

## 示例

```ts
// i18n/index.ts
import { usePreferredLanguages, useStorage } from '@vueuse/core'

const supported = ['zh-CN', 'en-US'] as const

// 用户显式选择优先，其次才是浏览器偏好
const saved = useStorage<string | null>('app:locale', null)

export function resolveLocale() {
  if (saved.value) return saved.value

  const langs = usePreferredLanguages().value
  for (const lang of langs) {
    // 前缀匹配：zh / zh-Hans-CN 都归到 zh-CN
    const hit = supported.find((s) => s.toLowerCase().startsWith(lang.split('-')[0].toLowerCase()))
    if (hit) return hit
  }
  return 'en-US'
}

export function setLocale(locale: string) {
  saved.value = locale // 用户选择后不再跟随浏览器
}
```

```vue
<script setup lang="ts">
import { usePreferredContrast } from '@vueuse/core'

const contrast = usePreferredContrast()
const highContrast = computed(() => contrast.value === 'more')
</script>

<template>
  <div :class="{ 'theme--high-contrast': highContrast }">内容</div>
</template>
```
