---
skill: vueuse
title: useNow
category: Time 时间
names: [useNow]
summary: 提供一个按间隔自动刷新的当前时间 ref，用于相对时间与倒计时展示
---

# `useNow`

> VueUse（vueuse）· 分类：Time 时间
> 返回目录：[index.md](../index.md)

## 用途

返回一个不断更新的 `Date` ref，间隔可配置。它本身不产出任何文案，但可以作为"时间源"驱动相对时间（"3 分钟前"）、倒计时、实时时钟等展示，配合 `useDateFormat` / `useTimeAgo` 使用。也可用 `pause()` / `resume()` 控制刷新。

## 何时使用 / 何时不用

- 用：页面需要显示相对时间并随时间推进自动更新。
- 用：倒计时需要每秒刷新剩余时长。
- 用：需要页面隐藏时暂停刷新以省电。
- 不用：只需要取一次当前时间，直接 `new Date()`。
- 不用：需要秒级以下精度的时间差，用 `performance.now()` 或 `useRafFn`。
- 不用：需要时间戳数字而非 `Date`，用 `useTimestamp`。

## 签名与返回值

```ts
const now = useNow({ interval: 1000, controls: true })
```

| 参数 / 选项         | 类型                      | 说明与默认值                                                    |
| ------------------- | ------------------------- | --------------------------------------------------------------- |
| `options.interval`  | `number`                  | 刷新间隔毫秒，默认 `1000`；`'requestAnimationFrame'` 可逐帧更新 |
| `options.immediate` | `boolean`                 | 默认 `true`；为 `false` 时不自动开始                            |
| `options.controls`  | `boolean`                 | 默认 `false`；`true` 时额外返回 `pause()` / `resume()`          |
| 返回类型            | `Ref<Date>`（带控制方法） | 另含内部 `counter` 便于调试                                     |

返回 `Ref<Date>`；`controls: true` 时对象上带 `pause` / `resume` / `isActive`。定时器随组件卸载自动清理。

## 使用规范

1. `interval` 要按展示精度设置：只显示"分钟前"用 `60_000`，逐秒倒计时才用 `1000`，否则白白刷新。
2. 每个组件各建一个 `useNow` 会产生多个定时器，多组件共享时用 `createSharedComposable` 包一层。
3. 配合 `useTimeAgo` 时把 `now` 作为 `options` 传入，避免它自己再开一个定时器。
4. 页面隐藏时应 `pause()`（需 `controls: true`），后台持续刷新无意义。
5. 它只是"时间源"，不要在里面写业务副作用；到点触发逻辑用 `useIntervalFn` 或 `watch`。
6. 服务端渲染时得到的是服务端时间，直接渲染会导致水合不一致，首屏建议渲染相对占位或用 `useMounted` 延后。
7. `interval: 'requestAnimationFrame'` 会逐帧更新，仅在动画类需求使用，普通展示不要用。
8. 依赖系统时钟，用户改系统时间会影响结果；对时间敏感的业务应以服务端时间为准。

## 反例

```ts
// 错误：10 个列表项各自 useNow，开了 10 个定时器
items.value.forEach(() => {
  const now = useNow()
  useTimeAgo(item.updatedAt)
})

// 错误：只显示"几分钟前"却用 1 秒刷新，白白耗电
const now = useNow({ interval: 1000 })
```

## 示例

```vue
<script setup lang="ts">
import { useDateFormat, useEventListener, useNow, useTimeAgo } from '@vueuse/core'
import { computed } from 'vue'

// 只显示"几分钟前"，1 分钟刷新一次即可，并开启控制以便页面隐藏时暂停
const now = useNow({ interval: 60_000, controls: true })

const createdAt = new Date(Date.now() - 3 * 60 * 60 * 1000)

// 把共享的时间源交给 useTimeAgo，避免重复开定时器
const relative = useTimeAgo(createdAt, { interval: 60_000 })

// 同一个 now 也可驱动精确时钟展示
const clock = useDateFormat(now, 'HH:mm')

// 页面隐藏时暂停刷新
useEventListener(document, 'visibilitychange', () => {
  document.hidden ? now.pause() : now.resume()
})

const deadline = Date.now() + 24 * 3600 * 1000
const expired = computed(() => now.value.getTime() > deadline)
</script>

<template>
  <p>更新于 {{ relative }}</p>
  <p>当前时间 {{ clock }}</p>
</template>
```
