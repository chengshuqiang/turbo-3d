---
skill: vueuse
title: useEventSource
category: Network 网络
names: [useEventSource, useWebSocket]
summary: 建立服务端单向推送或双向实时连接，含自动重连与连接状态管理
---

# `useEventSource` / `useWebSocket`

> VueUse（vueuse）· 分类：Network 网络
> 返回目录：[index.md](../index.md)

## 用途

`useEventSource` 封装 SSE，服务端单向推流（通知、进度、行情），自带 `EventSource` 实例与状态位；`useWebSocket` 封装 WebSocket 双向通信，输出 `send()`、`status`、`data` 与重连控制。两者都负责连接生命周期，省掉手写重连与关闭逻辑。

## 何时使用 / 何时不用

- 用：只需要服务端推、客户端不发消息（站内通知、任务进度）→ `useEventSource`。
- 用：需要双向实时通信（协作编辑、聊天）→ `useWebSocket`。
- 用：需要连接状态驱动 UI（重连中提示）。
- 不用：只需低频拉取，改用 `useIntervalFn` + 请求。
- 不用：需要请求缓存与离线队列，改用专门的实时 SDK 或 TanStack Query + 轮询。
- 不用：需要上传下载大文件，用普通 HTTP。

## 签名与返回值

```ts
const { data, status, close, error } = useEventSource(url, events?, options?)
const { data, status, send, open, close, ws } = useWebSocket(url, options?)
```

| 参数 / 选项                                          | 类型                    | 说明与默认值                                              |
| ---------------------------------------------------- | ----------------------- | --------------------------------------------------------- |
| `url`                                                | `string \| Ref<string>` | 连接地址，`ws://` / `wss://` 或 SSE 端点                  |
| `options.autoReconnect`                              | `boolean \| object`     | 默认 `false`（WebSocket）/ 需显式开启；可配重试次数与延迟 |
| `options.immediate`                                  | `boolean`               | 默认 `true`；为 `false` 时需手动 `open()`                 |
| `options.immediate` / `events`                       | `string[]`              | `useEventSource` 订阅的自定义事件名列表                   |
| `options.onConnected` / `onDisconnected` / `onError` | 回调                    | 连接生命周期钩子                                          |

`useEventSource` 返回 `data` / `event` / `status` / `error` / `close()`；`useWebSocket` 返回 `data` / `status`（`'OPEN'`/`'CLOSED'` 等）/ `send()` / `open()` / `close()` / `ws`。组件卸载时自动关闭连接。

## 使用规范

1. 页面隐藏时应主动 `close()` 或暂停重连，后台持续重连会放大服务端压力与耗电。
2. `autoReconnect` 默认不开启，必须显式配置，并配合指数退避，否则断网时会疯狂重试。
3. SSE 只支持服务端单向推，客户端发消息要走额外 HTTP 请求，需要双向就别选它。
4. `data` 是字符串，业务对象要自己 `JSON.parse`，并 `try/catch` 防止脏数据中断渲染。
5. 鉴权：SSE 无法自定义请求头，通常靠 Cookie 或 URL 带 token，注意 token 泄露风险与有效性。
6. 重连后服务端可能重放历史消息，前端要按消息 id 去重。
7. 组件外使用需手动 `close()`，否则连接泄漏；路由切换频繁的项目必须显式处理。
8. 代理与网关会断开长连接（常见 60s idle），需要心跳或服务端定时推送保活。

## 反例

```ts
// 错误：不开启重连也不处理断开，断网后界面一直停在旧数据
const { data } = useWebSocket('wss://api.example.com/ws')

// 错误：直接 JSON.parse 推来的数据，脏数据抛错导致后续消息全丢
watch(data, (raw) => {
  state.value = JSON.parse(raw)
})
```

## 示例

```vue
<script setup lang="ts">
import { useEventListener, useWebSocket } from '@vueuse/core'
import { onScopeDispose, ref, watch } from 'vue'

const messages = ref<TaskProgress[]>([])
const connected = ref(false)

const { status, data, send, close, open } = useWebSocket('wss://api.example.com/tasks', {
  immediate: false, // 登录后再连
  autoReconnect: {
    retries: 5,
    delay: 1000,
    onFailed: () => (connected.value = false),
  },
  onConnected: () => {
    connected.value = true
    send(JSON.stringify({ type: 'subscribe', topic: 'tasks' }))
  },
  onDisconnected: () => (connected.value = false),
})

// 解析失败要吞掉，不能中断后续消息
watch(data, (raw) => {
  try {
    messages.value.push(JSON.parse(raw))
  } catch {
    console.warn('丢弃非 JSON 消息', raw)
  }
})

function connect() {
  open()
}

// 页面隐藏断开，回到前台重连，避免后台空转
useEventListener(document, 'visibilitychange', () => {
  document.hidden ? close() : open()
})

onScopeDispose(close)
</script>

<template>
  <p>{{ connected ? '已连接' : `连接中（${status}）` }}</p>
  <button @click="connect">重新连接</button>
  <ul>
    <li v-for="m in messages" :key="m.id">{{ m.name }}：{{ m.percent }}%</li>
  </ul>
</template>
```
