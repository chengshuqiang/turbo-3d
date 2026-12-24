---
skill: vueuse
title: useMemoize
category: Utilities 工具
names: [useMemoize]
summary: 按入参缓存函数结果，暴露 cache 与删除清理方法，避免重复计算或请求
---

# `useMemoize`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

把函数包装成"按入参记忆结果"的版本：相同参数再次调用直接返回上次结果（同步值或已缓存的 Promise）。用于列表项重复格式化、路径解析、同样的接口参数多次调用时复用结果。返回函数带 `cache`（Map）与 `delete` / `clear` 方法手动清理。

## 何时使用 / 何时不用

- 用：纯计算函数在列表中按相同入参被反复调用。
- 用：同一查询参数在一次交互中被多处触发，想复用结果。
- 用：需要手动清理缓存的场景（下拉刷新时清空）。
- 不用：需要过期时间、并发去重、失效重取，改用 TanStack Query 或自己写带 TTL 的缓存。
- 不用：入参是频繁变化的大对象，缓存只会膨胀内存。
- 不用：只有一处调用，直接调用函数更简单。

## 签名与返回值

```ts
const memoized = useMemoize(fn)
memoized.cache.clear() // 清空全部
memoized.cache.delete(key) // 删除单项
```

| 参数 / 选项      | 类型                           | 说明与默认值                         |
| ---------------- | ------------------------------ | ------------------------------------ |
| `fn`             | `(...args) => T \| Promise<T>` | 被缓存的函数，同步/异步均可          |
| 缓存键           | 首个入参                       | 默认按第一个参数作为 key，按引用比较 |
| `memoized.cache` | `Map`                          | 缓存容器，可读可写，可手动 `clear()` |
| 自定义键         | —                              | 具体选项名以安装版本为准             |

返回包装后的函数（保留原参数签名），附带 `cache`、`delete(key)`、`clear()`。不随组件卸载自动清理，缓存是函数级的。

## 使用规范

1. 默认按第一个入参记忆，多参数函数会"只认第一个"，需要全部参数参与时先序列化成字符串再传。
2. 对象入参按引用比较，每次新对象都算未命中，会让缓存无限增长，这是最常见的误用。
3. 缓存不会过期，数据会变的查询必须手动 `cache.delete(key)` 或用带 TTL 的方案。
4. 异步函数会缓存 Promise，失败结果同样被缓存，需要 `catch` 后 `delete(key)` 允许重试。
5. 长时间存活的模块级缓存会一直占用内存，列表规模大时考虑限制大小（超出 `cache.size` 时清空）。
6. SSR 安全：模块级缓存会在不同请求间共享，用户相关数据绝不能放在模块顶层缓存，会造成串号。
7. 不要用它缓存"有副作用"的函数（写库、改状态），只缓存纯计算或幂等查询。
8. 手动清理的时机要明确（如下拉刷新、切换租户），否则用户会看到过期数据。

## 反例

```ts
// 错误：对象入参每次新引用，缓存永远不命中且持续膨胀
const getUser = useMemoize((q: { id: number }) => api.user(q.id))
await getUser({ id: 1 })

// 错误：异步失败也被缓存，用户重试永远拿到同一个失败 Promise
const detail = useMemoize((id: number) => api.detail(id))
```

## 示例

```ts
// utils/dict.ts
import { useMemoize } from '@vueuse/core'

// 入参是基本类型，缓存键稳定；失败时删除缓存以允许重试
export const getDict = useMemoize(async (code: string) => {
  try {
    return await api.dict(code)
  } catch (e) {
    getDict.cache.delete(code)
    throw e
  }
})

// 刷新字典：清掉对应项
export function refreshDict(code: string) {
  getDict.cache.delete(code)
  return getDict(code)
}
```

```vue
<script setup lang="ts">
import { getDict, refreshDict } from '@/utils/dict'

// 多个组件、多次调用同一 code 只发一次请求
const statusOptions = await getDict('order_status')

async function onRefresh() {
  await refreshDict('order_status')
}
</script>
```
