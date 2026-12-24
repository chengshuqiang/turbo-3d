---
skill: vueuse
title: useBroadcastChannel
category: Browser 浏览器
names: [useBroadcastChannel]
summary: 同源多标签页之间广播消息，用于登录态同步、数据变更通知
---

# `useBroadcastChannel`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

封装浏览器原生 `BroadcastChannel`，在同一网站的多个标签页 / iframe 之间收发消息。典型用途：一个标签页退出登录，其他标签页同步跳登录页；一个标签页改了数据，其他标签页自动刷新列表；避免同一账号在多个页面重复轮询。

## 何时使用 / 何时不用

- 用：多标签页需要状态同步（登录态、主题、语言）。
- 用：某个标签页完成写操作后通知其他标签页刷新。
- 用：同源的 iframe 与主页面之间传递轻量消息。
- 不用：跨域通信，用 `postMessage` + 显式校验来源。
- 不用：主线程与 Worker 通信，用 `useWebWorker` 或 Worker 自己的消息通道。
- 不用：服务端推送，用 `useEventSource` / `useWebSocket`。

## 签名与返回值

```ts
const { isSupported, data, post, close, error, isClosed } = useBroadcastChannel<T>(options)
```

| 成员                 | 类型                  | 说明                                     |
| -------------------- | --------------------- | ---------------------------------------- |
| `options.name`       | `string`              | 频道名，同源下同名即互通，必填           |
| `options.onMessage`  | `(event) => void`     | 收到消息的回调，也可用返回的 `data` 监听 |
| `isSupported`        | `Ref<boolean>`        | 浏览器是否支持，不支持时要降级或跳过     |
| `data`               | `Ref<T \| undefined>` | 最近一条消息                             |
| `post(value)`        | `(value: T) => void`  | 广播一条消息                             |
| `close()`            | `() => void`          | 关闭频道，组件卸载会自动关闭             |
| `error` / `isClosed` | ref                   | 错误信息与关闭状态                       |

消息使用结构化克隆算法传递，函数、DOM、类实例无法传输。

## 使用规范

1. 先读 `isSupported`，老浏览器或部分内嵌 WebView 不支持，必须提供降级路径（如直接不刷）。
2. 自己发的消息自己也会收到：回调里要按 `type` 判断并避免再次广播，否则会形成广播风暴。
3. 频道名全站统一并加业务前缀（`app:auth`、`order:changed`），避免与其他模块撞名。
4. 只传可序列化的纯数据（`{ type, payload }`），不要传 `Date` 以外的复杂对象。
5. 消息量要控制：高频事件（滚动、输入）不要走广播，改用本地状态。
6. 关闭时只关自己的频道，不要影响其他页面；`close()` 后 `post` 会抛错。
7. 登录态同步这类安全相关场景，收到消息后仍要向服务端确认，不能只信广播内容。

## 反例

```ts
// 错误：收到自己的广播后又广播一次，两个标签页互相触发形成死循环
const { post, data } = useBroadcastChannel({ name: 'order' })
watch(data, () => post({ type: 'refresh' }))

// 错误：不判断支持性，在不支持的环境下 post 直接抛错
post({ type: 'logout' })
```

## 示例

```ts
import { useBroadcastChannel } from '@vueuse/core'
import { watch } from 'vue'

type Message = { type: 'logout' } | { type: 'order-changed'; id: string }

// 频道名加业务前缀，避免撞名
const { isSupported, data, post } = useBroadcastChannel<Message>({ name: 'app:order' })

// 只处理其他页面发来的消息，本地写操作自己刷新即可
watch(data, (message) => {
  if (!message) return
  if (message.type === 'logout') {
    router.replace('/login')
  } else if (message.type === 'order-changed') {
    fetchList()
  }
})

function afterRemove(id: string) {
  post({ type: 'order-changed', id }) // 通知其他标签页刷新
}

// 不支持时静默降级，不影响主流程
if (!isSupported.value) {
  console.warn('当前环境不支持 BroadcastChannel，多标签同步已跳过')
}
```
