---
skill: vueuse
title: computedAsync
category: Reactivity 响应式
names: [computedAsync, computedEager, reactiveComputed]
summary: 提供支持异步 getter 的 computed、立即求值的 computed 与返回 reactive 的版本
---

# `computedAsync` / `computedEager` / `reactiveComputed`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

`computedAsync` 让 getter 返回 Promise，依赖变化时自动重新执行并写回结果（异步派生数据）；`computedEager` 在依赖变化时立即重算而不是首次读取时才计算（省掉一次懒求值）；`reactiveComputed` 把 `computed` 的结果转成 `reactive` 对象，便于整体传给子组件或做解构绑定。

## 何时使用 / 何时不用

- 用：派生值需要请求接口或读 IndexedDB，用 `computedAsync`。
- 用：计算结果被频繁读取，希望变化时就算好，用 `computedEager`。
- 用：`computed` 返回对象但下游需要 `reactive` 语义，用 `reactiveComputed`。
- 不用：需要缓存、重试、去重、失效策略，改用 TanStack Query。
- 不用：一次性的加载（详情初始化），用 `useAsyncState` 更合适。
- 不用：只是同步计算，直接用 `computed`。

## 签名与返回值

```ts
const data = computedAsync(async (onCancel) => fetchData(), initialState?, options?)
const eager = computedEager(() => props.a + props.b)
const obj = reactiveComputed(() => ({ a: x.value, b: y.value }))
```

| 参数 / 选项          | 类型                       | 说明与默认值                              |
| -------------------- | -------------------------- | ----------------------------------------- |
| `evaluationCallback` | `(onCancel) => Promise<T>` | 异步 getter，可用 `onCancel` 注册取消回调 |
| `initialState`       | `T`                        | 首次结果返回前的值，决定泛型              |
| `options.lazy`       | `boolean`                  | 是否延迟到首次读取才执行，默认 `false`    |
| `options.onError`    | `(e) => void`              | 异常回调；不传则错误被吞掉                |

`computedAsync` 返回 `ComputedRef<T>`（可能带 `onCancel` 的清理能力）；`computedEager` 返回 `ComputedRef<T>`；`reactiveComputed` 返回 `reactive` 对象。均在作用域内自动清理。

## 使用规范

1. 竞态必须自己处理：依赖快速变化时旧请求可能后到并覆盖新结果，用局部序号或 `onCancel` 取消。
2. `options.onError` 不传时异常会被静默丢弃，表现为"值一直是初始值"，务必显式记录错误。
3. 它不会缓存结果，每次依赖变化都会重新请求；需要缓存的场景换 TanStack Query。
4. 初始值必须与最终类型一致，用 `null` 时泛型写成 `T | null`，模板里判空。
5. `computedAsync` 内部有 `await`，服务端渲染时会真的发起请求，SSR 项目应加 `lazy` 或在客户端使用。
6. `computedEager` 适合被多个组件高频读取的派生值，但依赖链长时会带来额外重算，别滥用。
7. `reactiveComputed` 返回的对象不可整体替换，写入字段会丢失（下游改写无效），只用于只读消费。
8. 不要在 getter 里做副作用（改其他状态），依赖失效时会重复执行，难以排查。

## 反例

```ts
// 错误：不处理竞态，切换筛选后旧结果覆盖新结果
const list = computedAsync(() => api.list(keyword.value))

// 错误：吞掉错误，界面一直显示空列表也无法得知失败
const detail = computedAsync(() => api.detail(id.value))
```

## 示例

```vue
<script setup lang="ts">
import { computedAsync } from '@vueuse/core'
import { ref } from 'vue'

const keyword = ref('')
const error = ref<Error | null>(null)
let seq = 0

// 用序号丢弃过期响应，并把错误写入可展示状态
const list = computedAsync(
  async (onCancel) => {
    const current = ++seq
    const controller = new AbortController()
    onCancel(() => controller.abort()) // 依赖变化时取消旧请求
    const res = await api.search(keyword.value, { signal: controller.signal })
    if (current !== seq) return []
    return res
  },
  [] as Item[],
  {
    onError: (e) => {
      error.value = e as Error
    },
  },
)
</script>

<template>
  <input v-model="keyword" placeholder="搜索" />
  <p v-if="error">加载失败：{{ error.message }}</p>
  <ul v-else>
    <li v-for="item in list" :key="item.id">{{ item.name }}</li>
  </ul>
</template>
```
