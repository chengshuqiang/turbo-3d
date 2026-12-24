---
skill: vueuse
title: useFetch
category: Network 网络
names: [useFetch]
summary: 基于 fetch 的响应式请求封装，用链式 json()/text() 指定解析方式，适合简单 GET 拉取
---

# `useFetch`

> VueUse（vueuse）· 分类：Network 网络
> 返回目录：[index.md](../index.md)

## 用途

对浏览器 `fetch` 的薄封装：给定 URL 后返回 `data` / `error` / `isFetching` / `isFinished` / `canAbort` / `statusCode` / `execute` / `abort` 等响应式状态，省掉手写 loading 与错误位。它解决的是"发一次请求并把结果放进 ref"，不解决缓存、去重、重试、失效刷新。

## 何时使用 / 何时不用

- 用：加载字典、配置、静态 JSON 等一次性的简单 GET。
- 用：需要在模板里直接消费 `data` 与 `isFetching`。
- 用：在 `<Suspense>` 下 `await useFetch(url).json()` 取初始数据。
- 不用：需要缓存、重试、去重、轮询、乐观更新的业务数据，改用 TanStack Query（Vue Query）。
- 不用：需要统一的 baseURL、拦截器、鉴权刷新，改用 `createFetch` 预置选项或项目 axios 实例配 `useAxios`。
- 不用：分页列表与无限滚动，自己维护序号丢弃过期响应更可控。

## 签名与返回值

```ts
const { data, error, isFetching, isFinished, canAbort, statusCode, execute, abort } =
  useFetch(url, options?, config?).json<T>()
```

| 参数 / 选项                          | 类型                    | 说明与默认值                                           |
| ------------------------------------ | ----------------------- | ------------------------------------------------------ |
| `url`                                | `string \| Ref<string>` | 请求地址；为 ref 且开 `refetch` 时变更自动重发         |
| `options.immediate`                  | `boolean`               | 默认 `true`；为 `false` 时需手动 `execute()`           |
| `options.refetch`                    | `boolean`               | 默认 `false`；配合 ref 形式的 `url` 自动重发           |
| `options.timeout`                    | `number`                | 默认 `0`（不超时），单位毫秒；到时会自动 `abort()`     |
| `options.updateDataOnError`          | `boolean`               | 默认 `true`；5xx 时是否把错误响应的解析结果写入 `data` |
| `options.beforeFetch`                | `function`              | 请求前改写 `options`/`url`，或 `cancel()` 取消         |
| `options.afterFetch`                 | `function`              | 写入 `data` 前改写拿到的结果                           |
| `options.onFetchError`               | `function`              | 出错时改写 `data` 与 `error`                           |
| `.json<T>()` / `.text()` / `.blob()` | 链式                    | 指定解析方式，`data` 收到解析后的结果                  |

返回值中 `data` 是解析后的结果（用了 `.json()` 就是对象数组），`statusCode` 是响应状态码，`canAbort` 表示当前是否可中断。

## 使用规范

1. 解析方式用链式声明：`useFetch(url).json<T>()`；不写解析方法时 `data` 拿到的是 `Response`，直接取属性会是 `undefined`。
2. SSR 安全：`setup` 顶层直接 `await` 会让服务端也发请求，非同构接口要配 `immediate: false` 放到 `onMounted`。
3. 竞态自负：`refetch` 不会自动丢弃后到的旧响应，翻页、搜索场景要自己加递增序号或比对当前参数后丢弃。
4. `timeout` 到点会自动调用 `abort()`，不需要再自己包一层超时；`AbortError` 与网络错误都会进 `error`，展示时要区分。
5. `refetch` 只在 `url` 是 ref 时生效，传字符串不会因为外部参数变化重新请求。
6. 非 2xx 默认不抛错，要用 `statusCode` 或 `error` 判断；复盘 5xx 响应体时可配 `updateDataOnError` 与 `onFetchError`。
7. 组件卸载时自动 abort，但组件外调用需自己 `abort()`，否则请求泄漏。
8. 需要统一鉴权或 baseURL 时用 `createFetch` 生成预置实例，不要在每处重复写 `beforeFetch`；带 cookie 传 `fetchOptions: { credentials: 'include' }`。

## 反例

```ts
// 错误：没声明解析方式，data 里是 Response，取不到业务字段
const { data } = useFetch('/api/user')
console.log(data.value?.name)

// 错误：解析方法不是加在 data 上的
const { data } = useFetch('/api/user')
const user = await data.value.json()
```

```ts
// 错误：翻页依赖 refetch，旧响应后到会覆盖新页
const page = ref(1)
const { data } = useFetch(
  computed(() => `/api/list?page=${page.value}`),
  { refetch: true },
)
```

## 示例

```vue
<script setup lang="ts">
import { useFetch } from '@vueuse/core'
import { computed, onMounted, ref, watch } from 'vue'

interface DictItem {
  label: string
  value: string
}

const keyword = ref('')
const list = ref<DictItem[]>([])
const url = computed(() => `/api/dict?kw=${encodeURIComponent(keyword.value)}`)

// 链式 json 指定解析方式，data 直接是业务数据
const { data, error, isFetching, statusCode, execute, abort } = useFetch(url, {
  immediate: false, // 手动控制时机，避免 SSR 与服务端重复请求
  timeout: 8000,
  refetch: false,
}).json<DictItem[]>()

let seq = 0
async function load() {
  const current = ++seq
  await execute()
  if (current !== seq) return // 丢弃过期响应
  if (error.value || (statusCode.value ?? 200) >= 400) {
    list.value = [] // 失败时清空，避免展示上一轮数据造成误解
    return
  }
  list.value = data.value ?? []
}

watch(keyword, load, { immediate: true })
onMounted(load)
onBeforeUnmount(abort) // 组件外调用或提前离开时释放请求
</script>

<template>
  <input v-model="keyword" />
  <p v-if="isFetching">加载中…</p>
  <p v-else-if="error">加载失败：{{ error.message }}</p>
  <ul>
    <li v-for="item in list" :key="item.value">{{ item.label }}</li>
  </ul>
</template>
```
