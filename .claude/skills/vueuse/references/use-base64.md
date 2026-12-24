---
skill: vueuse
title: useBase64
category: Utilities 工具
names: [useBase64, useCached, useAsyncQueue, promiseTimeout]
summary: 提供 Base64 编解码、函数结果缓存、串行异步队列与 Promise 超时四类小工具
---

# `useBase64` / `useCached` / `useAsyncQueue` / `promiseTimeout`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

四个高频小工具：`useBase64` 处理文本/二进制的 Base64 编解码（图片预览、URL 传参）；`useCached` 给异步函数加结果缓存（相同入参复用）；`useAsyncQueue` 顺序执行一组任务并汇总结果（有依赖的串行请求）；`promiseTimeout` 给 Promise 加超时拒绝。

## 何时使用 / 何时不用

- 用：把图片/文件转成 dataURL 展示，或解码后端返回的 base64 文本。
- 用：重复调用同一查询函数希望命中缓存，用 `useCached`。
- 用：多步任务必须串行且要拿到每步结果，用 `useAsyncQueue`。
- 用：给任意 Promise 加超时保护，用 `promiseTimeout`。
- 不用：需要服务端缓存与失效策略，改用 TanStack Query。
- 不用：并发可控的执行（限流池），自己实现或引入 `p-limit`。
- 不用：需要真正中断超时的底层请求，`promiseTimeout` 不会 abort，需配 `AbortController`。

## 签名与返回值

```ts
const { base64, execute } = useBase64(options?)
const cachedFn = useCached(fn, options?)
const { result, activeIndex } = useAsyncQueue(tasks, options?)
const data = await promiseTimeout(1000, fetchData())
```

| 参数 / 选项                   | 类型                             | 说明与默认值                                                |
| ----------------------------- | -------------------------------- | ----------------------------------------------------------- |
| `useBase64` 的目标            | `string \| Blob \| ArrayBuffer`  | 通过 `execute(source)` 传入，编码读 `base64`，解码读 `text` |
| `useCached(fn)`               | `(key: any) => Promise<T>`       | 相同首个入参命中缓存；返回函数带 `cache` 可手动清理         |
| `useAsyncQueue(tasks)`        | `Array<{ task: () => Promise }>` | 串行执行，`activeIndex` 表示当前步，`result` 为每步结果数组 |
| `promiseTimeout(ms, promise)` | `number, Promise<T>`             | 超时后 reject；第三个参数控制超时是否抛错（以安装版本为准） |

`useCached` 返回新函数（附带 `cache` Map）；`useAsyncQueue` 返回 `result` / `activeIndex` / `finished`；`promiseTimeout` 直接返回 Promise。

## 使用规范

1. `useBase64` 是异步能力，`base64` / `text` 初始为空，模板要先判空再渲染预览。
2. 大文件转 Base64 会占用内存且体积膨胀约 33%，超过几 MB 应改用 `URL.createObjectURL`（见 `useObjectUrl`）。
3. `useCached` 以第一个入参做 key，传对象时按引用比较，几乎不会命中；要用对象请先序列化成字符串。
4. `useCached` 的缓存不会自动过期，数据会变的查询（如用户资料）必须手动清 `cache` 或改用请求库缓存。
5. `useAsyncQueue` 任一任务 reject 会中断后续步骤，需要"失败继续"就自行在任务内 `catch`。
6. `promiseTimeout` 只让外层 Promise 拒绝，底层请求仍在跑，配 `AbortController` 才能真正取消并释放连接。
7. SSR 安全：`useBase64` 依赖 `FileReader` / `btoa`，服务端不可用，放在 `onMounted` 或用户操作后调用。
8. 组件卸载时未完成的队列与超时仍会执行回调，回调里写状态前判断是否已卸载。

## 反例

```ts
// 错误：用对象做缓存 key，永不命中
const getUser = useCached((q: { id: number }) => api.user(q.id))
await getUser({ id: 1 })
await getUser({ id: 1 }) // 新对象引用，又重新请求

// 错误：只加超时不做取消，超时后请求仍在后台跑
await promiseTimeout(3000, fetch('/api/slow'))
```

## 示例

```ts
import { promiseTimeout, useAsyncQueue, useBase64, useCached } from '@vueuse/core'
import { ref } from 'vue'

// 1. 本地图片预览（限制体积）
const { base64, execute } = useBase64()
const preview = ref('')
async function toPreview(file: File) {
  if (file.size > 2 * 1024 * 1024) return // 大文件改用 createObjectURL
  await execute(file)
  preview.value = base64.value
}

// 2. 相同 id 复用请求结果
const fetchUser = useCached((id: number) => api.user(id))

// 3. 串行：先拿用户，再按其部门取配置
const { result, activeIndex, finished } = useAsyncQueue([
  { task: () => fetchUser(1) },
  { task: () => api.config(result.value[0]?.deptId) },
])

// 4. 超时保护 + 真正取消
async function loadWithTimeout(url: string) {
  const controller = new AbortController()
  try {
    return await promiseTimeout(5000, fetch(url, { signal: controller.signal }))
  } finally {
    controller.abort()
  }
}
```
