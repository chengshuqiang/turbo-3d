---
skill: vueuse
title: useWebWorker
category: Browser 浏览器
names: [useWebWorker, useWebWorkerFn, useFileSystemAccess]
summary: 把重计算搬进 Web Worker 避免阻塞主线程，并可访问本地文件系统
---

# `useWebWorker` / `useWebWorkerFn` / `useFileSystemAccess`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useWebWorker` 管理与一个 Worker 脚本的连接（`post` / `data` / `terminate`），适合需要多次往返的常驻 worker；`useWebWorkerFn` 把一个普通函数整体丢进 Worker 执行并返回 Promise 结果，适合一次性的重计算（大数组排序、加解密、图像处理）；`useFileSystemAccess` 通过 File System Access API 读写本地文件。

## 何时使用 / 何时不用

- 用：计算耗时超过 50ms 的逻辑（大数据解析、diff、压缩）。
- 用：需要与同一个 Worker 多次通信（增量计算）。
- 用：需要让用户选择目录并直接读写文件（桌面级 Web 应用）。
- 不用：计算很轻，Worker 的创建与序列化开销反而更大。
- 不用：需要访问 DOM，Worker 里没有 DOM，只能算数据。
- 不用：需要跨浏览器安全的本地读写，该 API 仅 Chromium 支持，需提供 `<input type="file">` 兜底。

## 签名与返回值

```ts
const { post, data, terminate } = useWebWorker(url, options?)
const { workerFn, worker, isWorking } = useWebWorkerFn(fn, options?)
const { file, fileHandle, open, save, create } = useFileSystemAccess(options?)
```

| 参数 / 选项        | 类型                                | 说明与默认值                              |
| ------------------ | ----------------------------------- | ----------------------------------------- |
| `url`              | `string \| URL`                     | Worker 脚本地址，需可访问且同源/CORS 允许 |
| `options.timeout`  | `number`                            | `useWebWorkerFn` 的执行超时，默认不限     |
| `options.types`    | `string`                            | `useFileSystemAccess` 接受的文件类型      |
| `options.dataType` | `'Text' \| 'ArrayBuffer' \| 'Blob'` | 读写文件的数据形态                        |

`useWebWorker` 返回 `post()` / `data`（`Ref`）/ `terminate()`；`useWebWorkerFn` 返回 `workerFn()`（Promise）/ `isWorking` / `worker`；`useFileSystemAccess` 返回 `file` / `fileHandle` / `isSupported` 与读写方法。

## 使用规范

1. 传给 Worker 的数据必须可结构化克隆：函数、类实例、Vue 响应式代理都无法传递，需先 `toRaw` 或用 `JSON.parse(JSON.stringify())` 简化。
2. `useWebWorkerFn` 内部用 `Blob` 动态生成脚本，CSP 严格的项目会被拦截，需配置 `worker-src blob:`。
3. 用完必须 `terminate()`，常驻 Worker 会占内存；组件卸载时也要释放。
4. Worker 里的错误不会抛到主线程，需要在 worker 内部控制并回传错误信息，否则 Promise 一直挂起。
5. 数据量大时序列化与反序列化本身也耗时，注意比较"搬数据"与"算数据"的收益。
6. `useFileSystemAccess` 必须由用户手势触发 `open()` / `save()`，权限句柄需要持久化才能下次免选。
7. SSR 安全：`Worker` 在服务端不存在，全部逻辑放到客户端；`useFileSystemAccess` 还需 `isSupported` 判断。
8. 移动端与 Firefox/Safari 对 File System Access 支持很差，必须准备 `<input type="file">` 降级路径。

## 反例

```ts
// 错误：传响应式对象给 Worker，抛出 DataCloneError
const rows = reactive([...]);
await workerFn(rows); // 需 toRaw 或传纯数据

// 错误：不 terminate，页面切换后 worker 仍在后台
useWebWorker('/worker.js');
```

## 示例

```ts
// worker 内部错误要显式回传，否则主线程 Promise 永远 pending
const { workerFn, isWorking } = useWebWorkerFn(
  (rows: number[]) => {
    // 这里在 Worker 线程执行，不能访问 DOM
    const sorted = rows.slice().sort((a, b) => a - b)
    return sorted.slice(0, 10)
  },
  { timeout: 10_000 },
)

async function top10(raw: number[]) {
  try {
    return await workerFn(raw) // 传纯数组，避免响应式代理
  } catch (e) {
    console.error('Worker 执行失败', e)
    return []
  }
}
```

```vue
<script setup lang="ts">
import { useWebWorkerFn } from '@vueuse/core'
import { ref } from 'vue'

const result = ref<number[]>([])
const { workerFn, isWorking } = useWebWorkerFn((list: number[]) =>
  list
    .slice()
    .sort((a, b) => b - a)
    .slice(0, 10),
)

async function compute() {
  const big = Array.from({ length: 500000 }, () => Math.random())
  result.value = await workerFn(big)
}
</script>

<template>
  <button :disabled="isWorking" @click="compute">{{ isWorking ? '计算中…' : '计算 Top10' }}</button>
  <p>{{ result.join(', ') }}</p>
</template>
```
