---
skill: vueuse
title: useTimeout
category: Animation 动画 / 定时
names: [useTimeout, useTimeoutFn]
summary: 延时执行一次回调或产出延时状态，返回可重启与停止的控制器
---

# `useTimeout` / `useTimeoutFn`

> VueUse（vueuse）· 分类：Animation 动画 / 定时
> 返回目录：[index.md](../index.md)

## 用途

`useTimeoutFn` 把 `setTimeout` 包成可控制的对象，返回 `isPending` / `start()` / `stop()`，组件卸载自动清理；`useTimeout` 在其上维护一个"是否已超时"的状态（`ready`），用于"提示 3 秒后自动消失""按钮 5 秒后可再点"。两者都只执行一次，不是周期任务。

## 何时使用 / 何时不用

- 用：需要延时执行一次的逻辑（关闭提示、延迟请求）。
- 用：需要"冷却时间"（按钮防连点、验证码重发）。
- 用：需要可取消的延时（用户又操作了就不执行）。
- 不用：需要周期执行，用 `useIntervalFn`。
- 不用：只需要延迟一个 Promise，`new Promise(r => setTimeout(r, ms))` 更直接。
- 不用：需要在下一帧之后执行，用 `nextTick`（DOM 更新）或 `useRafFn`（动画）。

## 签名与返回值

```ts
const { isPending, start, stop } = useTimeoutFn(cb, interval, options?)
const { ready, start, stop } = useTimeout(3000, options?)
```

| 参数 / 选项                 | 类型                | 说明与默认值                                     |
| --------------------------- | ------------------- | ------------------------------------------------ |
| `cb`                        | `(...args) => void` | 延时后执行的回调，参数通过 `start(...args)` 传入 |
| `interval`                  | `number`            | 延时毫秒，默认 `1000`                            |
| `options.immediate`         | `boolean`           | 默认 `true`；为 `false` 时不自动开始             |
| `options.immediateCallback` | `boolean`           | 为 `true` 时立即执行一次回调                     |

`useTimeoutFn` 返回 `isPending` / `start()` / `stop()`；`useTimeout` 返回 `ready`（`Ref<boolean>`）/ `start()` / `stop()`。定时器随组件卸载自动清除。

## 使用规范

1. 重复 `start()` 前先 `stop()`：虽然内部会重置，但依赖旧回调参数的逻辑容易错乱，显式停止更安全。
2. `isPending` 表示"还在等待"，与"已完成"不是互斥的布尔值，判断完成用 `!isPending && started`。
3. 回调里操作组件状态前要确认组件未卸载，特别是延时较长的场景，可加卸载标记。
4. 冷却类需求（验证码重发）要同时展示剩余秒数，用一个 `useInterval` 或 `useTimestamp` 驱动倒计时更友好。
5. 不要再套一层 `setTimeout`，两层延时难以排查且清理困难。
6. 定时器只在客户端存在，SSR 场景 `immediate: true` 可能造成服务端计时，建议显式关闭后客户端再 `start()`。
7. 组件外调用返回的 `stop` 必须手动执行，否则回调会在页面切换后仍触发。
8. 需要"用户停止输入 N 秒后再请求"这类语义，用 `useDebounceFn` / `watchDebounced`，不要手写超时。

## 反例

```ts
// 错误：延时回调里访问已卸载组件的状态
useTimeoutFn(() => {
  visible.value = false
}, 5000) // 用户可能已切换路由

// 错误：用 useTimeoutFn 实现输入防抖，每次输入都重启但参数混用
useTimeoutFn(() => api.search(keyword.value), 300) // 应使用 useDebounceFn
```

## 示例

```vue
<script setup lang="ts">
import { useTimeout, useTimeoutFn } from '@vueuse/core'
import { onScopeDispose, ref } from 'vue'

const tip = ref('')

// 提示 3 秒后自动消失：每次设置文案都重新开始计时
const { start: scheduleHide, stop: cancelHide } = useTimeoutFn(
  () => {
    tip.value = ''
  },
  3000,
  { immediate: false },
)

function showTip(text: string) {
  cancelHide() // 先停掉旧计时，避免提前清空
  tip.value = text
  scheduleHide()
}

// 冷却：5 秒后才允许再次发送
const { ready: canResend, start: startCooldown } = useTimeout(5000, { immediate: false })
async function sendCode() {
  if (!canResend.value) return
  await api.sendCode()
  startCooldown()
}

onScopeDispose(cancelHide)
</script>

<template>
  <p v-if="tip">{{ tip }}</p>
  <button @click="showTip('已保存')">保存</button>
  <button :disabled="!canResend" @click="sendCode">
    {{ canResend ? '获取验证码' : '请稍后再试' }}
  </button>
</template>
```
