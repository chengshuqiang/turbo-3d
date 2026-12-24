---
skill: vueuse
title: useImage
category: Browser 浏览器
names: [useImage, useMediaControls, useWebNotification]
summary: 管理图片加载状态、音视频播放控制与系统桌面通知的申请与展示
---

# `useImage` / `useMediaControls` / `useWebNotification`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useImage` 预加载图片并返回 `isLoading` / `isReady` / `error` 与自然尺寸；`useMediaControls` 把 `<video>` / `<audio>` 的播放状态、进度、音量、字幕包成响应式接口；`useWebNotification` 处理浏览器通知的权限申请与展示。三者都涉及浏览器专有 API 与用户授权。

## 何时使用 / 何时不用

- 用：需要在图片加载完成后才能测量尺寸或做裁剪。
- 用：自研播放器需要自定义进度条与播放/暂停按钮。
- 用：需要站内消息的桌面通知提醒。
- 不用：普通图片直接 `<img>` + CSS 占位即可，不必预加载。
- 不用：系统通知是强需求（如客服消息），优先用 Service Worker 的 Push API，页面关闭也能收到。
- 不用：只想播放一个短音效，用 `Audio` 或 `useSound`。

## 签名与返回值

```ts
const { isLoading, isReady, error } = useImage({ src: url })
const { playing, currentTime, duration, volume, play, pause } = useMediaControls(videoEl)
const { isSupported, permission, show, close, onClick } = useWebNotification({ title, body })
```

| 参数 / 选项                                       | 类型                                | 说明与默认值                           |
| ------------------------------------------------- | ----------------------------------- | -------------------------------------- |
| `useImage({ src })`                               | `{ src: string }`                   | 图片地址，变化时重新加载               |
| `useMediaControls(target)`                        | `MaybeElementRef<HTMLMediaElement>` | 媒体元素 ref，需已挂载                 |
| `useWebNotification` 的 `title` / `body` / `icon` | `MaybeRef<string>`                  | 通知内容                               |
| `requestPermissions`                              | `boolean`                           | 是否初始化时申请通知权限，默认 `false` |

`useImage` 返回 `isLoading` / `isReady` / `error` / `width` 等；`useMediaControls` 返回大量 `Ref` 与 `play` / `pause` / `seek` / 字幕开关；`useWebNotification` 返回 `isSupported`、`permission`、`show()` / `close()` 与 `onClick` 事件钩子。

## 使用规范

1. `useImage` 会真正发起网络请求，同一图片多处使用会重复下载，配合浏览器缓存或统一在数据层预取。
2. 图片跨域且用 `canvas` 处理时需设置 `crossOrigin`，否则画布被污染无法导出。
3. `useMediaControls` 的自动播放受浏览器策略限制，必须 `muted` 或由用户手势触发，否则 `play()` 抛 `NotAllowedError`。
4. 媒体元素被 `v-if` 移除时状态不会自动复位，重新挂载需重新绑定。
5. 通知权限一旦被用户拒绝，无法再次弹窗申请，必须给出手动开启的引导（浏览器站点设置）。
6. 通知内容不要放敏感信息，锁屏可见；同时准备站内兜底，权限未授予时降级为页内提示。
7. SSR 安全：三者都依赖浏览器对象，只在客户端调用；`useImage` 在服务端不会发起请求但会在客户端触发额外下载。
8. 移动端通知与媒体自动播放策略差异大，需真机验证；`useWebNotification` 在部分移动浏览器完全不可用。

## 反例

```ts
// 错误：没有用户手势就自动播放，浏览器拒绝并抛错
const { play } = useMediaControls(videoEl)
onMounted(() => play())

// 错误：初始化即申请通知权限，被拒后无法恢复
useWebNotification({ title: '欢迎', requestPermissions: true })
```

## 示例

```vue
<script setup lang="ts">
import { useImage, useMediaControls } from '@vueuse/core'
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'

const cover = ref('/cover.webp')
// 预加载后再决定是否渲染，避免尺寸抖动
const { isLoading, isReady, error } = useImage({ src: cover })

const videoEl = useTemplateRef<HTMLVideoElement>('video')
const { playing, currentTime, duration, play, pause, volume } = useMediaControls(videoEl, {
  src: '/demo.mp4',
})

// 由用户点击触发播放（含 iOS 兼容处理）
async function togglePlay() {
  try {
    playing.value ? pause() : await play()
  } catch {
    alert('当前浏览器限制自动播放，请再次点击')
  }
}

const progress = computed(() => (duration.value ? (currentTime.value / duration.value) * 100 : 0))

onBeforeUnmount(() => pause())
</script>

<template>
  <div v-if="isLoading" class="skeleton" />
  <img v-else-if="isReady" :src="cover" alt="封面" />
  <p v-else-if="error">封面加载失败</p>

  <video ref="video" muted playsinline />
  <button @click="togglePlay">{{ playing ? '暂停' : '播放' }}</button>
  <input v-model.number="volume" type="range" min="0" max="1" step="0.1" />
  <progress :value="progress" max="100" />
</template>
```
