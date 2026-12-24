---
skill: vueuse
title: useDevicesList
category: Sensors 传感器 / 输入
names: [useDevicesList, useDisplayMedia, useUserMedia]
summary: 枚举并获取摄像头、麦克风与屏幕共享流，含权限状态与设备热插拔更新
---

# `useDevicesList` / `useDisplayMedia` / `useUserMedia`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useDevicesList` 枚举可用音视频输入/输出设备并反映插拔变化，`useUserMedia` 申请摄像头/麦克风的 `MediaStream`，`useDisplayMedia` 申请屏幕共享流。三者共同点是都依赖 `navigator.mediaDevices` 与用户授权，必须处理拒绝与设备缺失。

## 何时使用 / 何时不用

- 用：视频会议、拍照上传需要选择设备并预览。
- 用：录制音频前先探测是否存在麦克风。
- 用：需要屏幕共享（演示、录屏）能力。
- 用：需要监听设备插拔后自动切换设备。
- 不用：只需要播放已有媒体文件，用原生 `<video>` + `useMediaControls`。
- 不用：需要录制并编码为文件，改用 `MediaRecorder` 自行封装。
- 不用：需要服务端转码或推流，必须对接专门的 SDK。

## 签名与返回值

```ts
const { devices, videoInputs, audioInputs, permissionGranted, ensurePermissions, isSupported } = useDevicesList(options?)
const { stream, enabled, start, stop } = useUserMedia({ constraints })
const { stream: displayStream, start: startShare, stop: stopShare } = useDisplayMedia()
```

| 参数 / 选项                  | 类型                     | 说明与默认值                                               |
| ---------------------------- | ------------------------ | ---------------------------------------------------------- |
| `options.constraints`        | `MediaStreamConstraints` | 设备约束，如 `{ video: true, audio: false }`               |
| `options.requestPermissions` | `boolean`                | `useDevicesList` 是否在初始化时申请权限，默认 `false`      |
| `options.enabled`            | `MaybeRef<boolean>`      | `useUserMedia` 是否自动开启，默认 `false` 需手动 `start()` |

`useDevicesList` 返回设备列表 `Ref<MediaDeviceInfo[]>`、分类列表、`permissionGranted`、`ensurePermissions()`；`useUserMedia` / `useDisplayMedia` 返回 `stream`（`Ref<MediaStream | null>`）、`enabled` 与 `start()` / `stop()`。

## 使用规范

1. 必须先 `isSupported` 判断，非安全上下文（http）下 `navigator.mediaDevices` 直接为 `undefined`。
2. 权限被拒会抛 `NotAllowedError`，必须 `try/catch` 并给出可操作提示（如何在浏览器设置里恢复），不要静默失败。
3. 设备标签在授权前为空字符串，需要展示设备名时要先 `ensurePermissions()` 或申请一次流。
4. 切换设备前必须先 `stop()` 旧流，否则摄像头指示灯常亮且部分平台无法重复打开。
5. 组件卸载务必停止轨道：`stream.getTracks().forEach(t => t.stop())`，仅置空 ref 不会释放设备。
6. `useDisplayMedia` 的屏幕共享需要用户选择窗口，用户点"取消"会 reject，按取消处理而非报错。
7. 移动端切换前后摄像头用 `facingMode: 'user' | 'environment'`，修改约束后需重新 `start()`。
8. SSR 安全：全部依赖 `navigator`，只在 `onMounted` 或用户手势后调用。

## 反例

```ts
// 错误：只把 stream 置空，摄像头仍在采集
onBeforeUnmount(() => {
  stream.value = null
})

// 错误：不判支持性，http 环境直接崩溃
const { start } = useUserMedia({ constraints: { video: true } })
await start() // TypeError: Cannot read properties of undefined
```

## 示例

```vue
<script setup lang="ts">
import { useDevicesList, useUserMedia } from '@vueuse/core'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const videoEl = ref<HTMLVideoElement>()
const deviceId = ref('')

const { videoInputs, permissionGranted, ensurePermissions, isSupported } = useDevicesList({
  requestPermissions: true,
})

const constraints = computed(() => ({
  video: deviceId.value ? { deviceId: { exact: deviceId.value } } : true,
  audio: false,
}))

const { stream, enabled, start, stop } = useUserMedia({ constraints })

async function openCamera() {
  try {
    await ensurePermissions()
    await start()
    if (videoEl.value) videoEl.value.srcObject = stream.value
  } catch (e) {
    // 区分拒绝与无设备，给出可操作提示
    alert(
      e instanceof DOMException && e.name === 'NotAllowedError'
        ? '请在浏览器设置中允许摄像头'
        : '未检测到摄像头',
    )
  }
}

// 切换设备时先释放旧流
watch(deviceId, async () => {
  if (enabled.value) {
    stop()
    await start()
  }
})

onBeforeUnmount(() => {
  stop()
  stream.value?.getTracks().forEach((t) => t.stop()) // 真正释放设备
})
</script>

<template>
  <div v-if="!isSupported">当前环境不支持摄像头</div>
  <template v-else>
    <select v-model="deviceId">
      <option v-for="d in videoInputs" :key="d.deviceId" :value="d.deviceId">
        {{ d.label || '未命名设备' }}
      </option>
    </select>
    <button @click="openCamera">开启摄像头</button>
    <video ref="videoEl" autoplay muted playsinline />
    <p v-if="!permissionGranted">尚未授权，设备名可能为空</p>
  </template>
</template>
```
