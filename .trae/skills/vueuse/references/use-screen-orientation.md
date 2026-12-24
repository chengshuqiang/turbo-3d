---
skill: vueuse
title: useScreenOrientation
category: Browser 浏览器
names: [useScreenOrientation]
summary: 读取屏幕方向与角度并支持锁定，用于移动端横竖屏适配
---

# `useScreenOrientation`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

把 `screen.orientation` 封装成响应式：`orientation`（`portrait-primary` / `landscape-primary` 等）、`angle`（0/90/180/270），并提供 `lockOrientation()` / `unlockOrientation()` 主动锁定方向。用于移动端 H5 的视频页、图表页、扫码页需要感知或强制横竖屏。

## 何时使用 / 何时不用

- 用：H5 需要按横竖屏切换布局或隐藏部分内容。
- 用：视频、图表页允许横屏，需要知道当前角度。
- 用：游戏 / 全屏展示页需要锁定方向。
- 不用：只是做响应式布局，用 `useMediaQuery` 或 CSS 媒体查询即可，不必关心方向。
- 不用：桌面端场景，方向恒定没有意义，加了只是无用分支。
- 不用：需要用户手动旋转提示的复杂交互，直接用 CSS `orientation: portrait` 媒体查询更简单。

## 签名与返回值

```ts
const { isSupported, orientation, angle, lockOrientation, unlockOrientation } =
  useScreenOrientation()
```

| 成员                    | 类型                              | 说明                                                 |
| ----------------------- | --------------------------------- | ---------------------------------------------------- |
| `isSupported`           | `Ref<boolean>`                    | 是否支持 Screen Orientation API                      |
| `orientation`           | `Ref<string>`                     | 当前方向，如 `portrait-primary`、`landscape-primary` |
| `angle`                 | `Ref<number>`                     | 旋转角度，取值 `0` / `90` / `180` / `270`            |
| `lockOrientation(type)` | `(type: string) => Promise<void>` | 锁定方向，需全屏且用户手势触发                       |
| `unlockOrientation()`   | `() => void`                      | 解除锁定                                             |

## 使用规范

1. `lockOrientation` 多数浏览器要求页面处于全屏状态、且在用户手势（点击）中调用，否则会 reject，必须 `try/catch`。
2. 锁定值用标准枚举（`portrait`、`landscape`、`portrait-primary` 等），不要自造字符串。
3. 判断方向不要比较字符串全等：`portrait-primary` 与 `portrait-secondary` 都表示竖屏，用 `orientation.value.startsWith('portrait')`。
4. 先读 `isSupported`，不支持的浏览器直接跳过锁定逻辑，不要弹错误提示打扰用户。
5. 离开页面或退出全屏时解除锁定，否则用户切到其他页面仍被限制方向。
6. 方向变化会触发组件重排，图表需要在变化后 `resize()`，否则会变形。
7. 不要在桌面端渲染「请旋转屏幕」的遮罩，用媒体查询限定 `(pointer: coarse)` 之类的移动端条件。

## 反例

```ts
// 错误：直接比较全等，portrait-secondary 会被判成非竖屏
const isPortrait = orientation.value === 'portrait-primary'

// 错误：不在手势中调用，且没有 catch，控制台报未捕获的 rejection
lockOrientation('landscape')
```

## 示例

```ts
import { useScreenOrientation } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { computed, watch } from 'vue'

const { isSupported, orientation, angle, lockOrientation, unlockOrientation } =
  useScreenOrientation()

// 前缀判断，覆盖 primary / secondary
const isPortrait = computed(() => orientation.value?.startsWith('portrait') ?? true)

// 方向变化后通知图表重绘
watch(angle, () => {
  chartInstance?.resize()
})

// 必须由用户点击触发，且要处理 reject
async function enterLandscape() {
  if (!isSupported.value) return
  try {
    await document.documentElement.requestFullscreen()
    await lockOrientation('landscape')
  } catch {
    ElMessage.warning('当前浏览器不支持锁定横屏，请手动旋转设备')
  }
}

function exitLandscape() {
  unlockOrientation()
  if (document.fullscreenElement) document.exitFullscreen()
}
```
