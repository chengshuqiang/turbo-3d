---
skill: vueuse
title: useTimeAgo
category: Time 时间
names: [useTimeAgo, useTimeAgoIntl]
summary: 把时间转换成"3 分钟前"等相对描述，并自动随时间推进刷新文案
---

# `useTimeAgo` / `useTimeAgoIntl`

> VueUse（vueuse）· 分类：Time 时间
> 返回目录：[index.md](../index.md)

## 用途

把绝对时间转成人类可读的相对描述（"刚刚""3 分钟前""2 天后"），并按预设节奏自动刷新，无需自己开定时器。`useTimeAgoIntl` 基于 `Intl.RelativeTimeFormat`，天然支持多语言，适合国际化项目。

## 何时使用 / 何时不用

- 用：列表里的"最后更新""评论时间"。
- 用：需要"还有 2 小时过期"的提示文案。
- 用：多语言站点的相对时间，用 `useTimeAgoIntl` 并传 `locales`。
- 不用：需要精确到秒的时间展示，用 `useDateFormat`。
- 不用：需要倒计时数字（`00:59`），自己用 `useTimestamp` 计算。
- 不用：需要复杂的日历文案（"昨天上午"），用 i18n 库或 `Intl.DateTimeFormat` 组合。

## 签名与返回值

```ts
const text = useTimeAgo(time, options?)
const intlText = useTimeAgoIntl(time, { locales: 'zh-CN', ... })
```

| 参数 / 选项                          | 类型                              | 说明与默认值                                 |
| ------------------------------------ | --------------------------------- | -------------------------------------------- |
| `time`                               | `Date \| number \| string \| Ref` | 目标时间，传 ref 才跟随变化                  |
| `options.interval`                   | `number`                          | 自动刷新间隔，默认按距离智能调整（约 30 秒） |
| `options.locales`                    | `string`                          | `useTimeAgoIntl` 的语言，如 `'zh-CN'`        |
| `options.units`                      | `string[]`                        | 允许参与的最大单位（如只用到天）             |
| `options.showSecond` / `options.max` | —                                 | 是否显示秒、上限阈值，具体以安装版本为准     |

返回 `ComputedRef<string>`，内部会按间隔自动重算，随组件卸载停止刷新。

## 使用规范

1. 大量列表项各自调用会创建大量定时器，应把 `useNow` 提升为共享时间源并作为 `options.interval` 的驱动传给它们。
2. 时间源必须是日期/时间戳，传 `null` 或空串会得到 `"Invalid Date"` 相关文案，渲染前先判空。
3. 服务端与客户端时间不同，SSR 首屏直接渲染会出现水合不一致，建议首屏用占位或渲染绝对时间。
4. 后端返回秒级时间戳要 `* 1000`，否则文案会变成"56 年前"。
5. 未来时间会输出"后"的文案，但系统时钟偏差大时会出现"1 秒后"却又很旧的观感，敏感场景以服务端时间为准。
6. `useTimeAgoIntl` 的语言必须与页面语言一致，否则会出现中英混排文案。
7. `interval` 设得过小会频繁重渲染，只显示"几小时前"时给 60 秒甚至更大。
8. SSR 安全：不依赖 `window` 以外的东西，但渲染结果依赖当前时间，务必保证两端一致或延后到客户端。

## 反例

```ts
// 错误：秒级时间戳直接传入
const text = useTimeAgo(1700000000) // 显示 1970 年相关文案

// 错误：每个列表项各自创建，产生上百个定时器
rows.value.forEach((r) => useTimeAgo(r.updatedAt))
```

## 示例

```vue
<script setup lang="ts">
import { useTimeAgo, useTimeAgoIntl } from '@vueuse/core'
import { computed, ref } from 'vue'

interface Comment {
  id: number
  createdAt: string
}
const comments = ref<Comment[]>([])

// 判空 + 统一格式化，避免 Invalid Date
function toDate(value?: string) {
  return value ? new Date(value) : Date.now()
}

// 中文相对时间：只显示到"天"，减少刷新频率
const latestText = useTimeAgo(
  computed(() => toDate(comments.value[0]?.createdAt)),
  {
    interval: 60_000,
    units: ['year', 'month', 'day', 'hour', 'minute'],
  },
)

// 国际化版本：语言跟随页面
const intlText = useTimeAgoIntl(
  computed(() => toDate(comments.value[0]?.createdAt)),
  {
    locales: 'zh-CN',
    interval: 60_000,
  },
)
</script>

<template>
  <p v-if="comments.length">最新评论：{{ latestText }}</p>
  <p v-else>暂无评论</p>
  <p>{{ intlText }}</p>
</template>
```
