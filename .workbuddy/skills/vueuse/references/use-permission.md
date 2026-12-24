---
skill: vueuse
title: usePermission
category: Browser 浏览器
names: [usePermission, useBluetooth, useShare, useEyeDropper]
summary: 检测并订阅浏览器权限状态，并为蓝牙、系统分享、取色器等能力做可用性封装
---

# `usePermission` / `useBluetooth` / `useShare` / `useEyeDropper`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`usePermission` 查询并订阅某项权限的状态（`granted` / `denied` / `prompt`），`useBluetooth` 封装 Web Bluetooth 的请求、连接与断开，`useShare` 封装 `navigator.share`，`useEyeDropper` 调用屏幕取色器。共同点是"能力检测优先"：先看 `isSupported`，再决定入口是否可用。

## 何时使用 / 何时不用

- 用：需要知道摄像头/通知/定位权限是否已被拒绝，从而给出引导文案。
- 用：需要按权限状态决定按钮是否可点。
- 用：需要调用系统分享（移动端体验优于自定义弹层）。
- 用：需要连接低功耗蓝牙设备（如体脂秤、手环）。
- 不用：只需要申请一次权限，直接调用对应 API 并在 `catch` 里处理拒绝。
- 不用：需要跨浏览器一致的读写设备能力，改用专门的 SDK 或原生容器。
- 不用：只想隐藏按钮，CSS/条件渲染即可，不必引入权限订阅。

## 签名与返回值

```ts
const state = usePermission('geolocation')       // Ref<PermissionState>
const { isSupported, isConnected, requestDevice, connect, disconnect } = useBluetooth(options?)
const { isSupported, share } = useShare()
const { isSupported: canPick, open } = useEyeDropper()
```

| 参数 / 选项                                                           | 类型                                                                               | 说明与默认值                  |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------- |
| `descriptor`                                                          | `'geolocation' \| 'notifications' \| 'camera' \| 'microphone' \| { name: string }` | `usePermission` 的权限描述    |
| `useBluetooth` 的 `acceptAllDevices` / `filters` / `optionalServices` | —                                                                                  | 透传给 `requestDevice` 的选项 |
| `useShare` 的返回值                                                   | `{ title?, text?, url?, files? }`                                                  | 传给 `share()` 的内容         |
| `isSupported`                                                         | `Ref<boolean>`                                                                     | 当前环境是否支持该能力        |

`usePermission` 返回 `Ref<'granted' | 'denied' | 'prompt'>`（不支持时可能为 `'denied'`）；其余三者返回 `isSupported` 与对应动作方法，`useBluetooth` 额外有 `device` / `server` / `isConnected`。

## 使用规范

1. 权限查询不会主动申请：`prompt` 表示"还没问过"，真正申请仍需调用对应 API 或由用户手势触发。
2. 用户若永久拒绝，页面无法再次弹授权框，只能引导去浏览器站点设置，文案要写清路径。
3. Safari/Firefox 对 `usePermission` 支持的权限项有限，`isSupported` 与返回状态都需真机验证。
4. Web Bluetooth 仅 Chromium 系支持，且必须 HTTPS + 用户手势，`requestDevice` 会弹出系统选择器。
5. `useShare` 在不支持时会退回 `undefined`，必须准备"复制链接"作为兜底。
6. 分享/连接成功后要复位状态，否则下次点击沿用旧的 `device` 或抛出重复操作错误。
7. SSR 安全：全部依赖 `navigator` 与 `document`，只在客户端调用，不要用其状态渲染首屏分支。
8. 不要为了"能力检测"在 `computed` 里反复调用这些 composable，提到 `setup` 顶层一次。

## 反例

```ts
// 错误：读 usePermission 结果就想当然认为已授权
const state = usePermission('camera')
// if (state.value === 'prompt') 直接开摄像头，实际仍会被拒

// 错误：不判 isSupported 就调用分享，旧浏览器直接抛错
await share({ url: location.href })
```

## 示例

```vue
<script setup lang="ts">
import { useClipboard, usePermission, useShare } from '@vueuse/core'
import { computed } from 'vue'

// 订阅通知权限状态
const notifyState = usePermission('notifications')
const blocked = computed(() => notifyState.value === 'denied')

// 系统分享，附带剪贴板兜底
const { isSupported: canShare, share } = useShare()
const { copy } = useClipboard()

async function onShare() {
  const payload = { title: '示例页面', url: window.location.href }
  if (canShare.value) {
    try {
      await share(payload)
      return
    } catch {
      // 用户取消时也走兜底，逻辑保持简单
    }
  }
  await copy(payload.url)
}
</script>

<template>
  <button @click="onShare">{{ canShare ? '分享' : '复制链接' }}</button>
  <p v-if="blocked">通知权限已被拒绝，请到浏览器站点设置中重新开启</p>
  <button v-else-if="notifyState === 'prompt'" @click="requestNotify">开启通知</button>
</template>
```
