---
skill: vueuse
title: useDateFormat
category: Time 时间
names: [useDateFormat]
summary: 按模板字符串把时间格式化为可读文本，支持多语言与自定义时段
---

# `useDateFormat`

> VueUse（vueuse）· 分类：Time 时间
> 返回目录：[index.md](../index.md)

## 用途

把 `Date`、时间戳或 ISO 字符串按格式串（`YYYY-MM-DD HH:mm:ss`、`MM月DD日`、`ddd`）输出为展示文本，返回 `ComputedRef`，输入源变化时自动重算。用来替代手写 `getFullYear()` 拼接与补零，避免漏零、时区错位。

## 何时使用 / 何时不用

- 用：表格列、详情页需要固定格式的日期时间展示。
- 用：格式会随语言或用户设置变化（配 `locales`）。
- 用：输入是响应式时间（如 `useNow`）需要跟着刷新。
- 不用：需要"3 分钟前"这类相对时间，改用 `useTimeAgo` / `useTimeAgoIntl`。
- 不用：需要复杂时区换算与日历系统，改用 `dayjs` / `date-fns` / `Temporal`。
- 不用：需要可编辑的日期选择器，用 UI 组件库的日期控件。

## 签名与返回值

```ts
const text = useDateFormat(source, 'YYYY-MM-DD HH:mm', options?)
```

| 参数 / 选项              | 类型                              | 说明与默认值                                                                                 |
| ------------------------ | --------------------------------- | -------------------------------------------------------------------------------------------- |
| `source`                 | `Date \| string \| number \| Ref` | 时间源，传 ref 才具备跟随能力；非法值返回空串                                                |
| `formatStr`              | `string`                          | 默认 `'YYYY-MM-DD'`；支持 `YYYY` / `MM` / `DD` / `HH` / `mm` / `ss` / `SSS` / `ddd` / `A` 等 |
| `options.locales`        | `string \| Intl.LocalesArgument`  | 影响 `ddd`（星期）与 `MMMM`（月份名）的本地化输出                                            |
| `options.customMeridiem` | `(hour, minute) => string`        | 自定义 `A`（上午/下午）的文案                                                                |

返回 `ComputedRef<string>`，源变化自动重算，无需手动清理。

## 使用规范

1. 只用于展示：格式串里的 `MM` 是月份、`mm` 是分钟，大小写写错会得到错误文本，务必对照文档。
2. 时间戳单位是毫秒，后端返回秒级时间戳时要先 `* 1000`，否则会显示 1970 年。
3. 服务端与客户端时区可能不同，SSR 场景下格式化成日期文本会造成水合不一致，建议首屏渲染 ISO 原文或 时间戳，客户端再格式化。
4. `useDateFormat` 不做时区转换，用户跨时区时展示的是浏览器本地时间，需要统一时区就用 `dayjs.tz` 之类。
5. `source` 传普通字符串只格式化一次，不会随外部变量变化，需要响应式请传 `computed`。
6. 非法时间（空串、`null`）返回空字符串，模板里不要再用 `v-if` 之外的方式判空。
7. 高频时间（每秒刷新）配合 `useNow({ interval: 1000 })`，不要自己再开定时器。
8. 大量列表项都格式化时，考虑统一在数据处理阶段格式化成字符串，减少渲染期计算。

## 反例

```ts
// 错误：后端是秒级时间戳，直接格式化得到 1970 年
const text = useDateFormat(1700000000, 'YYYY-MM-DD')

// 错误：格式串大小写混用，MM（月）写成了 mm（分）
const wrong = useDateFormat(new Date(), 'YYYY-mm-DD')
```

## 示例

```vue
<script setup lang="ts">
import { useDateFormat, useNow } from '@vueuse/core'
import { computed } from 'vue'

// 秒级时间戳统一转毫秒后再格式化
const rawCreatedAt = 1700000000
const createdAt = useDateFormat(rawCreatedAt * 1000, 'YYYY-MM-DD HH:mm', { locales: 'zh-CN' })

// 实时时钟：每秒刷新，交给 useNow 驱动
const now = useNow({ interval: 1000 })
const clock = useDateFormat(now, 'HH:mm:ss')
const weekday = useDateFormat(now, 'ddd', { locales: 'zh-CN' })

// 中文年月日
const friendly = useDateFormat(now, 'YYYY年MM月DD日')
</script>

<template>
  <p>创建于：{{ createdAt }}</p>
  <p>{{ friendly }} {{ weekday }} {{ clock }}</p>
</template>
```
