---
skill: vueuse
title: useDeviceMotion
category: Sensors 传感器 / 输入
names: [useDeviceMotion, useDeviceOrientation, useDevicePixelRatio]
summary: 读取设备加速度、陀螺仪方向与像素比，用于摇一摇、视差与高清屏适配
---

# `useDeviceMotion` / `useDeviceOrientation` / `useDevicePixelRatio`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useDeviceMotion` 输出加速度与旋转速率（摇一摇、运动检测），`useDeviceOrientation` 输出设备朝向角（视差、全景、摇杆），`useDevicePixelRatio` 输出设备像素比（Canvas 高清渲染、按 DPR 选图）。三者都基于浏览器传感器事件。

## 何时使用 / 何时不用

- 用：移动端"摇一摇"触发反馈或调试入口。
- 用：用陀螺仪做轻量视差背景。
- 用：Canvas / 图表按 `devicePixelRatio` 设置画布尺寸避免模糊。
- 用：按 DPR 选择 `@1x` / `@2x` 图片资源。
- 不用：需要精确姿态与 AR 级数据，改用 WebXR 或原生能力。
- 不用：桌面端为主的交互，传感器事件无意义。
- 不用：只想监听屏幕旋转，用 `screen.orientation` 或 CSS 媒体查询更轻。

## 签名与返回值

```ts
const { acceleration, rotationRate, interval, isSupported } = useDeviceMotion()
const { alpha, beta, gamma, absolute, isSupported } = useDeviceOrientation()
const { pixelRatio } = useDevicePixelRatio()
```

| 参数 / 选项      | 类型                                  | 说明与默认值                        |
| ---------------- | ------------------------------------- | ----------------------------------- |
| `options.window` | `Window`                              | 指定目标窗口，默认当前 `window`     |
| `acceleration`   | `Ref<{ x, y, z } \| null>`            | 不含重力的加速度，单位 m/s²         |
| `rotationRate`   | `Ref<{ alpha, beta, gamma } \| null>` | 各轴旋转速率，单位 度/秒            |
| `pixelRatio`     | `Ref<number>`                         | 设备像素比，如 2、3，随窗口缩放变化 |

返回值均为 `Ref`；`isSupported` 表示当前环境是否支持对应事件。事件监听随组件卸载自动移除。

## 使用规范

1. SSR 安全：`isSupported` 在服务端为 `false`，不要用它决定首屏内容。
2. iOS 13+ 需用户手势后调用 `DeviceOrientationEvent.requestPermission()` 才可监听，纯自动监听会拿到空值，需绑定到按钮点击。
3. 传感器事件频率高（可达每秒数十次），回调里只更新 ref，重活交给防抖或 `useRafFn` 合并。
4. 摇一摇判定要算加速度模长并设阈值 + 冷却时间，直接比较单轴会误判。
5. `useDevicePixelRatio` 在窗口缩放、跨屏拖动时会变化，Canvas 需重建并按 DPR 缩放 `ctx`。
6. 权限被拒时不要静默失败，要提示"未授权传感器"并保留手动操作入口。
7. 不要在后台页面持续使用传感器，页面隐藏时应停止监听以省电。
8. 桌面浏览器多数不支持运动传感器，功能需做能力降级而非硬依赖。

## 反例

```ts
// 错误：iOS 未请求权限，alpha 恒为 null 却直接用于渲染
const { alpha } = useDeviceOrientation()
const rotate = computed(() => `rotate(${alpha.value}deg)`)

// 错误：每次事件都直接改 DOM 布局，导致掉帧
useDeviceMotion() // 配合 watch 里同步写 el.style 抖动明显
```

## 示例

```vue
<script setup lang="ts">
import { useDeviceMotion, useDeviceOrientation, useDevicePixelRatio } from '@vueuse/core'
import { useTemplateRef, ref, watch } from 'vue'

const canvasEl = useTemplateRef<HTMLCanvasElement>('canvas')
const { pixelRatio } = useDevicePixelRatio()

// 按 DPR 缩放画布，避免高清屏模糊
watch(
  pixelRatio,
  (dpr) => {
    const el = canvasEl.value
    if (!el) return
    el.width = el.clientWidth * dpr
    el.height = el.clientHeight * dpr
    el.getContext('2d')?.scale(dpr, dpr)
  },
  { immediate: true },
)

// iOS 必须由用户手势触发授权
const { alpha, isSupported } = useDeviceOrientation()
const tilt = ref(0)
async function enableSensor() {
  const anyEvent = DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<string>
  }
  if (typeof anyEvent.requestPermission === 'function') {
    const state = await anyEvent.requestPermission()
    if (state !== 'granted') return
  }
  watch(alpha, (v) => {
    tilt.value = v ?? 0
  })
}

const { acceleration } = useDeviceMotion()
// 摇一摇：用模长 + 冷却，避免单轴误判
function isShaking() {
  const a = acceleration.value
  if (!a) return false
  return Math.hypot(a.x, a.y, a.z) > 15
}
</script>

<template>
  <button v-if="isSupported" @click="enableSensor">启用传感器</button>
  <canvas ref="canvas" :style="{ transform: `rotate(${tilt / 20}deg)` }" />
</template>
```
