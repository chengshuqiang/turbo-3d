---
skill: vueuse
title: useStorageAsync
category: State 状态
names: [useStorageAsync, useIDBKeyval]
summary: 异步读写持久化存储，适合大对象与 IndexedDB，避免同步序列化阻塞主线程
---

# `useStorageAsync` / `useIDBKeyval`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

`useStorageAsync` 与 `useStorage` 用法一致，但读写走异步自定义存储（如封装 IndexedDB、远程接口），不会同步阻塞主线程；`useIDBKeyval` 直接对接 IndexedDB 的单键存储，适合存大数组、缓存列表、离线数据。二者都是"值先在内存里响应式生效，落盘异步完成"。

## 何时使用 / 何时不用

- 用：需要持久化的数据超过几十 KB（离线数据、草稿、缓存列表）。
- 用：存储介质本身是异步的（IndexedDB、Extension storage、远程偏好）。
- 用：需要避免 `localStorage` 同步写入造成的卡顿。
- 不用：只存主题、语言等小配置，用 `useStorage` 更简单。
- 不用：需要事务、多表关联查询，直接用 `idb` 库操作 IndexedDB。
- 不用：需要跨标签页强一致同步，IndexedDB 无 `storage` 事件机制，需自行用 `BroadcastChannel`。

## 签名与返回值

```ts
const state = useStorageAsync(key, defaults, storage, options?)
const state2 = useIDBKeyval(key, defaults, options?)
```

| 参数 / 选项             | 类型               | 说明与默认值                                                |
| ----------------------- | ------------------ | ----------------------------------------------------------- |
| `key`                   | `string`           | 存储键名                                                    |
| `defaults`              | `T`                | 初始值，读取完成前先使用它                                  |
| `storage`               | `AsyncStorageLike` | 需实现异步 `getItem` / `setItem`，`useIDBKeyval` 内部已提供 |
| `options.mergeDefaults` | `boolean`          | 与对象默认值合并，默认 `false`                              |
| `options.onReady`       | —                  | 首次读取完成回调（具体字段以安装版本为准）                  |

返回 `Ref<T>`（带 `delete` 等方法）。读取是异步的，返回值在首次读取完成前等于 `defaults`；无需手动清理。

## 使用规范

1. 首次读取未完成前拿到的是 `defaults`，不要在这期间把它当"用户真实数据"写回或做业务判断。
2. 连续快速写入时只有最后一次保证落盘，中间值可能被合并，不能依赖"每次写都持久化"。
3. 写入失败（配额超限、隐私模式）不会自动重试，需要自己 `catch` 并提示。
4. 关闭页面时未完成的异步写入可能丢失，关键数据要在交互时等待写入完成（如 `await` 显式调用）。
5. 大对象仍不宜无节制增长，IndexedDB 配额受磁盘限制，需要定期清理过期缓存。
6. `useIDBKeyval` 不支持跨标签页变更通知，多窗口场景需配 `BroadcastChannel` 自行同步。
7. SSR 安全：服务端没有 IndexedDB，会一直返回 `defaults`，首屏不要用它决定渲染分支。
8. 与 `useStorage` 混用同一 key 会造成两份互相覆盖的数据，key 要区分或彻底迁移。

## 反例

```ts
// 错误：把首次读取前的默认值当真实数据参与业务判断
const cache = useIDBKeyval('cache', [])
if (cache.value.length === 0) initRemoteData() // 读取还没完成就初始化

// 错误：写入不 catch，配额超限时静默失败
await setValue() // 未处理拒绝
```

## 示例

```ts
// composables/useOfflineList.ts
import { useIDBKeyval } from '@vueuse/core'
import { ref } from 'vue'

export function useOfflineList(key = 'offline:list') {
  // 大数组放在 IndexedDB，避免 localStorage 同步序列化卡顿
  const cached = useIDBKeyval<Task[]>('offline:tasks', [])
  const ready = ref(false)

  async function load() {
    const res = await api.tasks()
    cached.value = res // 写入异步落盘
    ready.value = true
  }

  return { cached, ready, load }
}
```

```vue
<script setup lang="ts">
import { useOfflineList } from '@/composables/useOfflineList'

const { cached, ready, load } = useOfflineList()

// 首屏先用缓存渲染（注意：读取完成前是默认值，可用 ready 做骨架屏）
onMounted(load)
</script>

<template>
  <div v-if="!ready">加载中…</div>
  <ul v-else>
    <li v-for="t in cached" :key="t.id">{{ t.title }}</li>
  </ul>
</template>
```
