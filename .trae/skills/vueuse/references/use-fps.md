---
skill: vueuse
title: useFps
category: Sensors 传感器 / 输入
names: [useFps, useIdle, useGeolocation, usePageLeave, useParallax]
summary: 采集帧率与空闲状态，读取定位、离开页面信号并实现滚动视差
---

# `useFps` / `useIdle` / `useGeolocation` / `usePageLeave` / `useParallax`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useFps` 用 `requestAnimationFrame` 采样实际帧率（性能面板、低端机降级），`useIdle` 判断用户是否长时间无操作（自动登出、暂停轮询），`useGeolocation` 读定位，`usePageLeave` 在鼠标移出窗口上沿时给出信号（挽回弹窗），`useParallax` 把滚动/鼠标位置映射为偏移值。

## 何时使用 / 何时不用

- 用：需要判断低帧率时关闭动画或减少渲染量。
- 用：需要"15 分钟无操作自动登出"。
- 用：需要附近门店、距离计算，用 `useGeolocation`。
- 用：需要页面级视差或鼠标跟随，用 `useParallax`。
- 不用：需要精确性能指标（LCP/CLS），改用 `usePerformanceObserver` 或监控 SDK。
- 不用：需要定位用于关键业务（计费、打卡），必须服务端校验，且要处理拒绝。
- 不用：纯装饰性动效，优先用 CSS，省 JS 开销。

## 签名与返回值

```ts
const fps = useFps({ every: 10 })
const { idle, lastActive, reset } = useIdle(5 * 60_000)
const { coords, locatedAt, error, resume, pause } = useGeolocation(options?)
const { left } = usePageLeave()
const { style } = useParallax(target, options?)
```

| 参数 / 选项                                                         | 类型     | 说明与默认值                   |
| ------------------------------------------------------------------- | -------- | ------------------------------ |
| `useFps({ every })`                                                 | `number` | 每统计多少帧更新一次，默认 10  |
| `useIdle(timeout)`                                                  | `number` | 空闲判定毫秒，默认 60000       |
| `useGeolocation` 的 `enableHighAccuracy` / `timeout` / `maximumAge` | —        | 透传给 `GeolocationOptions`    |
| `useParallax` 的 `source` / `scale` / `roller`                      | —        | 视差来源与强度，按安装版本为准 |

`useFps` 返回 `Ref<number>`；`useIdle` 返回 `{ idle, lastActive, reset }`；`useGeolocation` 返回 `coords` / `locatedAt` / `error` / `isSupported`；`usePageLeave` 返回 `Ref<boolean>`；`useParallax` 返回 `{ style, tilt, roll }` 等可绑定样式。

## 使用规范

1. `useFps` 依赖 `requestAnimationFrame` 持续运行，用完要停（组件外调用需自行清理），否则常开采样耗电。
2. 帧率只是观感指标，不要用它做业务判定阈值，设备差异极大。
3. `useIdle` 的计时基于用户事件，输入框内长时间打字会被判为空闲吗？不会，但 iframe 内操作不算，需注意跨域嵌入场景。
4. 自动登出前应给"即将退出"提示并可续期，直接踢出体验极差。
5. 定位失败要给兜底坐标与手动选择入口，不能阻塞主流程。
6. 定位需要 HTTPS 与用户授权，iOS 还需 `NSLocationWhenInUseUsageDescription` 等原生配置，Web 端只能尽力。
7. `usePageLeave` 只在鼠标离开视口上方时触发一次，触屏设备无效，不要作为唯一流失信号。
8. `useParallax` 在滚动中持续更新偏移，务必用 `transform` 而非 `top/left`，避免触发重排。

## 反例

```ts
// 错误：定位失败就当 0,0，用户看到"距离 3000 公里"
const { coords } = useGeolocation()

// 错误：用帧率驱动业务分支
const fps = useFps()
if (fps.value < 30) showFallback() // 阈值随设备波动，结果不可复现
```

## 示例

```vue
<script setup lang="ts">
import { useFps, useIdle, useParallax } from '@vueuse/core'
import { computed, useTemplateRef, watch } from 'vue'

// 低帧率时关闭装饰动画
const fps = useFps({ every: 30 })
const lowPerf = computed(() => fps.value > 0 && fps.value < 30)

// 15 分钟无操作提示登出
const { idle } = useIdle(15 * 60 * 1000)
watch(idle, (v) => {
  if (v) showIdleWarning() // 先提示，再给续期入口
})

// 视差：只在允许动画时启用
const target = useTemplateRef<HTMLElement>('banner')
const { style } = useParallax(target, { scale: 0.2 })
</script>

<template>
  <div ref="banner" class="banner" :style="lowPerf ? {} : style">
    <span>横幅内容</span>
  </div>
  <p v-if="lowPerf">已自动降低动效以保持流畅（当前 {{ Math.round(fps) }} FPS）</p>
</template>
```
