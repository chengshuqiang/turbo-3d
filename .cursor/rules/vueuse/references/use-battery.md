---
skill: vueuse
title: useBattery
category: Sensors 传感器 / 输入
names: [useBattery, useNetwork, useOnline]
summary: 读取电量、网络类型与在线状态，用于低电量提示、网络降级与离线横幅
---

# `useBattery` / `useNetwork` / `useOnline`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useBattery` 读设备电量与充电状态，`useNetwork` 读连接类型、有效类型、是否省流量，`useOnline` 只返回在线布尔值。用于移动端低电量省流提示、弱网降级（切低清图）、断网时的全局横幅与请求拦截。

## 何时使用 / 何时不用

- 用：移动端播放视频前判断是否低电量或省流量模式。
- 用：弱网（`effectiveType` 为 `2g`/`slow-2g`）时自动降级资源。
- 用：断网时展示横幅并暂停轮询。
- 用：提交表单前判断离线，提前给出提示。
- 不用：需要可靠的连接质量判断，它们只是提示性 API，改用实际请求耗时与失败率。
- 不用：需要断网后自动重试队列，改用请求库的重试插件。
- 不用：服务端渲染中判断网络，服务端没有这些 API。

## 签名与返回值

```ts
const { level, charging, chargingTime, dischargingTime, isSupported } = useBattery()
const { isOnline, type, effectiveType, saveData, downlink, rtt, isSlow } = useNetwork()
const isOnline2 = useOnline()
```

| 参数 / 选项    | 类型 | 说明与默认值                                                               |
| -------------- | ---- | -------------------------------------------------------------------------- |
| `useBattery()` | 无参 | 返回 `level`（0~1）、`charging`、时间估算与 `isSupported`                  |
| `useNetwork()` | 无参 | 返回 `isOnline`、`type`、`effectiveType`、`saveData`、`downlink`、`rtt` 等 |
| `useOnline()`  | 无参 | 返回 `Ref<boolean>`，等价于 `navigator.onLine` 的响应式版本                |

返回值均为 `Ref`，随浏览器事件更新；`isSupported` 为 `Ref<boolean>`，不支持时为 `false` 且其余值保持默认。

## 使用规范

1. `navigator.onLine` 只表示"有没有网络接口"，连着无网 WiFi 也算在线，不能替代请求失败判断。
2. 必须先判断 `isSupported`（Battery、Network Information 在 Safari/Firefox 支持有限，以安装版本与目标浏览器为准），否则会误读默认值 0。
3. SSR 安全：三者都在客户端访问 `navigator`，`setup` 顶层调用不报错但服务端恒为默认值，不要据此决定首屏结构。
4. 断网时不要继续定时轮询接口，只会放大失败日志，应在离线分支里 `pause()` 定时器。
5. 网络状态会频繁抖动（切基站），相关副作用要加防抖，避免来回触发降级逻辑。
6. 电池与网络信息属于隐私相关能力，部分浏览器需安全上下文（HTTPS）。
7. 不要用 `effectiveType` 做精确带宽估算，它只是粗粒度分档。
8. 恢复在线后需要重新拉数据时，监听 `isOnline` 从 `false` 变 `true` 再 `execute()`，不要无条件刷新。

## 反例

```ts
// 错误：不判断支持性，低端浏览器恒判为低电量
const { level } = useBattery()
const lowPower = computed(() => level.value < 0.2) // 不支持时 level 为 0

// 错误：离线仍继续轮询
useIntervalFn(() => api.ping(), 5000) // 未与 useOnline 联动
```

## 示例

```vue
<script setup lang="ts">
import { useBattery, useNetwork, useOnline } from '@vueuse/core'
import { computed } from 'vue'

const { isOnline } = useNetwork()
const isSupportedBattery = useBattery()
const { level, charging, isSupported } = isSupportedBattery

// 只有明确支持且非充电、电量低于 20% 才提示
const lowPower = computed(
  () => isSupported.value && !charging.value && level.value > 0 && level.value < 0.2,
)

const { saveData, effectiveType } = useNetwork()
// 弱网或省流量模式下降级为低清图
const imageQuality = computed(() =>
  saveData.value || effectiveType.value === '2g' ? 'low' : 'high',
)

const offlineTip = computed(() => (isOnline.value ? '' : '网络已断开，数据可能不是最新'))
</script>

<template>
  <div v-if="offlineTip" class="banner">{{ offlineTip }}</div>
  <p v-if="lowPower">电量偏低，建议开启省电模式</p>
  <img :src="`/cover-${imageQuality}.webp`" alt="封面" />
</template>
```
