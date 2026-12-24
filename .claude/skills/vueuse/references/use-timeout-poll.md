---
skill: vueuse
title: useTimeoutPoll
category: Utilities 工具
names: [useTimeoutPoll, useToNumber, useToString]
summary: 以递归超时方式轮询任务并控制启停，同时提供字符串与数字的响应式互转
---

# `useTimeoutPoll` / `useToNumber` / `useToString`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

`useTimeoutPoll` 用 `setTimeout` 递归调度轮询任务：上次任务结束才排下一次，天然避免 `setInterval` 的并发堆叠，并返回 `isActive` / `pause()` / `resume()`。`useToNumber` / `useToString` 把字符串与数字做响应式互转（表单输入、URL 参数），省掉 `watch` + 转换样板。

## 何时使用 / 何时不用

- 用：轮询"任务状态"这类耗时不确定的接口（上传进度、构建结果）。
- 用：轮询到终态后需要立刻停止。
- 用：表单里 `v-model` 拿到的是字符串，但业务需要数字。
- 不用：固定节拍、不需要等上一次完成的心跳，用 `useIntervalFn`。
- 不用：需要后台也精确轮询，浏览器会限制定时器，需服务端推送（`useEventSource`）。
- 不用：只是单纯 `Number(x)` 转换一次，直接转即可。

## 签名与返回值

```ts
const { isActive, pause, resume } = useTimeoutPoll(fn, interval, options?)
const num = useToNumber(source, options?)
const str = useToString(source)
```

| 参数 / 选项                                         | 类型                                    | 说明与默认值                                  |
| --------------------------------------------------- | --------------------------------------- | --------------------------------------------- |
| `fn`                                                | `() => Promise<void> \| void`           | 轮询任务，返回 Promise 才会等其结束再排下一次 |
| `interval`                                          | `number`                                | 间隔毫秒，默认 `1000`                         |
| `options.immediate`                                 | `boolean`                               | 默认 `true`；为 `false` 时需 `resume()`       |
| `useToNumber` 的 `options.radix` / `options.method` | `number` / `'parseInt' \| 'parseFloat'` | 进制与解析方法，默认 `parseInt` / 10          |

`useTimeoutPoll` 返回 `isActive` / `pause()` / `resume()`；`useToNumber` 返回 `ComputedRef<number>`，`useToString` 返回 `ComputedRef<string>`。

## 使用规范

1. 任务必须返回 Promise 才能"串行"，写成同步函数会按固定节拍连发，等于 `setInterval`。
2. 到终态（成功/失败/超时）必须在回调里 `pause()`，否则一直请求。
3. 轮询失败要区分可重试与不可重试，连续失败应退避或暂停，避免打爆后端。
4. `useToNumber` 对非法字符串返回 `NaN`，参与计算前用 `Number.isFinite` 判断。
5. `useToNumber` 用 `parseInt` 会截断小数（`'1.9'` → `1`），需要小数时显式传 `method: 'parseFloat'`。
6. `useToString` 对 `null` / `undefined` 的输出需要按项目约定处理，渲染前判空或给默认值。
7. SSR 安全：定时器与转换都是纯客户端/纯计算，服务端不会真正轮询，但 `immediate: true` 会在服务端创建计时器。
8. 组件外调用返回的 `pause` 必须手动执行，递归定时器不会自动停止。

## 反例

```ts
// 错误：轮询到成功也不停，持续请求
useTimeoutPoll(async () => {
  status.value = await api.status()
}, 2000)

// 错误：用 parseInt 转换金额，小数被截断
const price = useToNumber(input, { radix: 10 }) // '12.5' -> 12
```

## 示例

```ts
import { useTimeoutPoll } from '@vueuse/core'
import { ref } from 'vue'

export function useTaskStatus(taskId: number) {
  const status = ref<'pending' | 'running' | 'done' | 'failed'>('pending')
  let failures = 0

  const { isActive, pause, resume } = useTimeoutPoll(
    async () => {
      try {
        const res = await api.taskStatus(taskId)
        status.value = res.status
        failures = 0

        // 到终态立即停止轮询
        if (res.status === 'done' || res.status === 'failed') pause()
      } catch {
        failures += 1
        if (failures >= 3) pause() // 连续失败退避停止
      }
    },
    2000,
    { immediate: false },
  )

  return { status, isActive, pause, resume }
}
```

```vue
<script setup lang="ts">
const { status, isActive, resume } = useTaskStatus(1)
resume() // 由业务时机决定开始轮询
</script>

<template>
  <p>{{ status }}（{{ isActive ? '轮询中' : '已停止' }}）</p>
</template>
```
