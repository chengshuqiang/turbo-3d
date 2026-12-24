---
skill: vueuse
title: useNow
category: Animation 动画 / 定时
names: [useNow, useTimestamp]
summary: 按固定间隔产出当前时间对象或时间戳，作为定时展示的时间源
---

# `useNow` / `useTimestamp`

> VueUse（vueuse）· 分类：Animation 动画 / 定时
> 返回目录：[index.md](../index.md)

## 用途

两者都是"会自己走的时钟"：`useNow` 每次刷新产出一个 `Date` 对象，`useTimestamp` 产出毫秒时间戳数字。在动画与定时分类里，它们用来驱动实时时钟、倒计时、进度刷新，替代手写 `setInterval` + `ref` 的样板。

## 何时使用 / 何时不用

- 用：需要每秒/每分钟刷新的时间展示。
- 用：倒计时需要与真实时间同步（而不是累加计数器）。
- 用：只需要时间戳数字做比较或计算，用 `useTimestamp`。
- 不用：需要"经过多少毫秒"的节拍计数，用 `useInterval` 的 `counter`。
- 不用：需要逐帧动画时间，用 `useRafFn` 提供的回调时间戳。
- 不用：只需一次当前时间，直接 `Date.now()`。

## 签名与返回值

```ts
const now = useNow({ interval: 1000 })
const ts = useTimestamp({ interval: 1000 })
```

| 参数 / 选项         | 类型                                | 说明与默认值                                      |
| ------------------- | ----------------------------------- | ------------------------------------------------- |
| `options.interval`  | `number \| 'requestAnimationFrame'` | 刷新间隔毫秒，默认 `1000`                         |
| `options.immediate` | `boolean`                           | 默认 `true`；为 `false` 时需手动启动              |
| `options.controls`  | `boolean`                           | 默认 `false`；为 `true` 时返回 `pause` / `resume` |
| 返回值              | `Ref<Date>` / `Ref<number>`         | `useTimestamp` 为毫秒时间戳                       |

定时器随组件卸载自动清理；`controls: true` 时才提供暂停/恢复能力。

## 使用规范

1. 间隔要与展示精度匹配：只显示分钟不必要每秒刷新。
2. `useTimestamp` 更适合参与计算（差值、比较），避免反复把 `Date` 转数字。
3. 多组件共享同一个时钟时用 `createSharedComposable` 包装，减少定时器数量。
4. 页面隐藏（`document.hidden`）时暂停，切回前台再恢复，避免后台空转。
5. 系统时钟可被用户修改，倒计时的"截止时间"必须来自服务端，不能靠本地累加。
6. 服务端渲染时钟必然与水合时间不同，首屏用占位或把展示延后到挂载后。
7. `interval: 'requestAnimationFrame'` 会逐帧更新，只在动画中需要，展示场景不要用。
8. 不要把业务副作用写进时钟的 `watch`（如每秒发一次请求），那是 `useIntervalFn` 的职责。

## 反例

```ts
// 错误：每个列表项都创建一个时钟
rows.value.map(() => useNow())

// 错误：用本地累加做倒计时，切后台后时间不准
const remain = useTimestamp({ interval: 1000 }) // 未与截止时间对齐
```

## 示例

```vue
<script setup lang="ts">
import { useDateFormat, useEventListener, useNow, useTimestamp } from '@vueuse/core'
import { computed } from 'vue'

// 展示型时钟：每秒刷新，页面隐藏时暂停
const now = useNow({ interval: 1000, controls: true })
const clock = useDateFormat(now, 'HH:mm:ss')

// 计算型：时间戳参与倒计时差值计算
const ts = useTimestamp({ interval: 1000 })
const deadline = serverDeadline // 由接口返回的毫秒时间戳
const remainSec = computed(() => Math.max(0, Math.floor((deadline - ts.value) / 1000)))
const finished = computed(() => remainSec.value === 0)

useEventListener(document, 'visibilitychange', () => {
  document.hidden ? now.pause() : now.resume()
})
</script>

<template>
  <p>当前时间：{{ clock }}</p>
  <p v-if="finished">活动已结束</p>
  <p v-else>剩余 {{ Math.floor(remainSec / 60) }} 分 {{ remainSec % 60 }} 秒</p>
</template>
```
