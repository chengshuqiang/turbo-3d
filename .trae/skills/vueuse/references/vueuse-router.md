---
skill: vueuse
title: "@vueuse/router"
category: 扩展包
names: [@vueuse/router, useRouteQuery, useRouteParams, useRouteHash]
summary: 把路由 query、params、hash 变成双向绑定的响应式 ref，写入即同步 URL
---

# `@vueuse/router` / `useRouteQuery` / `useRouteParams` / `useRouteHash`

> VueUse（vueuse）· 分类：扩展包
> 返回目录：[index.md](../index.md)

## 用途

把 vue-router 的 `query` / `params` / `hash` 包装成可读可写的 ref：读值时随路由变化更新，写值时自动同步到 URL（默认 `replace`，不产生历史记录）。用于分页页码、筛选条件、Tab 切换等"应该体现在地址栏"的状态，实现刷新保持与可分享链接。

## 何时使用 / 何时不用

- 用：分页页码、搜索关键词、筛选条件需要刷新后保持。
- 用：Tab / 视图切换希望可分享、可前进后退。
- 用：需要把 `?page=2` 这样的字符串转成数字（`transform: Number`）。
- 不用：只是一次性读取路由参数，用 `useRoute()` 即可。
- 不用：敏感信息（token、手机号）不要放 URL，会被日志与分享泄露。
- 不用：纯组件内部状态，放 URL 会污染历史与链接。

## 签名与返回值

```ts
const page = useRouteQuery('page', 1, { transform: Number })
const id = useRouteParams('id')
const hash = useRouteHash('#top')
```

| 参数 / 选项                        | 类型                  | 说明与默认值                                      |
| ---------------------------------- | --------------------- | ------------------------------------------------- |
| `name`                             | `string`              | query / params 的键名                             |
| `defaultValue`                     | `T`                   | URL 中不存在时的默认值                            |
| `options.transform`                | `(value) => T`        | 读值时转换，如 `Number`、`v => v === '1'`         |
| `options.mode`                     | `'replace' \| 'push'` | 写入方式，默认 `'replace'`；`push` 会产生历史记录 |
| `options.router` / `options.route` | —                     | 指定实例，默认取当前上下文                        |

三者返回可写 `Ref`，读取随路由变化更新；写入立即同步 URL（异步生效，下一 tick 才反映到 `route`）。

## 使用规范

1. 必须安装 `vue-router` 并从 `@vueuse/router` 导入，`@vueuse/core` 里没有这些 API。
2. URL 里永远是字符串，读业务类型必须用 `transform`（如 `Number`），否则 `page` 会是 `'2'` 导致计算错误。
3. 写入是异步的，同一 tick 内连续赋值会合并，不要写完立刻读 `route.query` 做判断。
4. 默认 `replace` 不新增历史记录；需要"用户可后退"的分页/筛选才用 `push`，否则历史会被塞满。
5. 多个 `useRouteQuery` 写入同一路由会各自触发一次导航，尽量合并为一次 `router.push({ query })`。
6. `params` 变化通常意味着组件复用（同一路由不同 id），必须 `watch` 它重新请求数据，不能只依赖 `onMounted`。
7. SSR 安全：服务端路由与客户端一致时才能保证水合一致，首屏数据应基于服务端解析的 query。
8. 不要用它替代 `router.push` 做页面跳转，它只负责单个键的读写。

## 反例

```ts
// 错误：不做类型转换，page 是字符串，参与算术时变成拼接
const page = useRouteQuery('page', 1)
next() // page.value + 1 => "11"

// 错误：写完立刻读，路由还没更新
page.value = 2
console.log(route.query.page) // 仍是旧值
```

## 示例

```ts
// composables/useListQuery.ts
import { useRouteQuery } from '@vueuse/router'
import { computed } from 'vue'

export function useListQuery() {
  // URL 里是字符串，用 transform 转成需要的类型
  const page = useRouteQuery('page', 1, { transform: Number })
  const keyword = useRouteQuery('kw', '')
  const status = useRouteQuery<'all' | 'open' | 'closed'>('status', 'all')

  // 写入 replace，避免每次筛选都塞一条历史记录
  function reset() {
    page.value = 1
    keyword.value = ''
    status.value = 'all'
  }

  const params = computed(() => ({
    page: page.value,
    keyword: keyword.value,
    status: status.value,
  }))

  return { page, keyword, status, params, reset }
}
```

```vue
<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import { useListQuery } from '@/composables/useListQuery'

const { page, keyword, status, params } = useListQuery()

// 任一参数变化都重新拉取（页码与筛选合并成一次请求）
watchDebounced(params, () => loadList(params.value), { debounce: 200, immediate: true })
</script>

<template>
  <input v-model="keyword" placeholder="搜索" />
  <select v-model="status">
    <option value="all">全部</option>
    <option value="open">进行中</option>
    <option value="closed">已结束</option>
  </select>
  <button @click="page = page + 1">下一页</button>
</template>
```
