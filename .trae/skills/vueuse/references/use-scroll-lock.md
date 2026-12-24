---
skill: vueuse
title: useScrollLock
category: Sensors 传感器 / 输入
names: [useScrollLock, useInfiniteScroll]
summary: 锁定元素或整页滚动以配合弹窗，或在滚动到底部时触发加载更多
---

# `useScrollLock` / `useInfiniteScroll`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useScrollLock(document.body, true)` 锁住背景滚动，避免弹窗打开时页面跟着滑动；返回值是布尔 ref，置 `false` 即解锁。`useInfiniteScroll` 监听滚动容器触底时调用加载回调，并暴露 `isLoading` / `reset()`，用于列表分页加载。

## 何时使用 / 何时不用

- 用：移动端弹窗、抽屉、全屏选择器需要禁止背景滚动。
- 用：需要滚动到底部自动加载下一页。
- 用：需要在锁定/解锁时保留原滚动位置。
- 不用：只是隐藏溢出，直接给容器加 `overflow: hidden` 更简单（但会丢失滚动位置）。
- 不用：需要虚拟滚动长列表，用 `useVirtualList`。
- 不用：需要"下拉刷新"，`useInfiniteScroll` 不支持，需自行实现。

## 签名与返回值

```ts
const locked = useScrollLock(document.body, initialState?)
const { isLoading, reset } = useInfiniteScroll(target, onLoadMore, options?)
```

| 参数 / 选项         | 类型                                     | 说明与默认值                                             |
| ------------------- | ---------------------------------------- | -------------------------------------------------------- |
| `target`            | `MaybeElementRef`                        | 要锁滚动的元素（通常是 `document.body`）或触底监听的容器 |
| `initialState`      | `boolean`                                | 是否立即锁定，默认 `false`                               |
| `options.distance`  | `number`                                 | 距底部多少像素触发加载，默认 `0`                         |
| `options.direction` | `'top' \| 'bottom' \| 'left' \| 'right'` | 触发方向，默认 `'bottom'`                                |

`useScrollLock` 返回可写 `Ref<boolean>`；`useInfiniteScroll` 返回 `isLoading`（`Ref<boolean>`）与 `reset()`（复位内部状态，便于重新触发）。两者事件监听随组件卸载自动解绑。

## 使用规范

1. 多处同时锁定会互相干扰（组件各自持有一个 ref），同一时刻只应由最上层弹层负责锁定，或用引用计数统一管理。
2. 锁定会改变 `overflow`，页面宽度变化可能引起横向抖动，需要补偿滚动条宽度。
3. 关闭弹窗必须解锁，异常路径（请求失败、路由跳转）也要解锁，建议在 `onScopeDispose` 中兜底。
4. `useInfiniteScroll` 的回调返回 Promise 时才会自动维护 `isLoading`，同步函数不会。
5. 加载完毕没有更多数据时要主动去掉监听或置空目标容器，否则会反复触发最后一页请求。
6. 触底触发是"到达边界"语义，容器高度不足时可能立即触发，需判断内容是否已撑满。
7. SSR 安全：两者都依赖 DOM 滚动，服务端无意义，不要在 `setup` 顶层对 `document.body` 操作。
8. 移动端 `body` 锁定在 iOS 上可能失效，需同时设置 `position: fixed` 并记录 `scrollTop`。

## 反例

```ts
// 错误：多个弹层各自锁定与解锁，内层关闭时把背景也解锁了
const locked = useScrollLock(document.body, true)

// 错误：回调是同步函数，isLoading 永远为 false，无法阻止重复加载
useInfiniteScroll(el, () => {
  load()
})
```

## 示例

```vue
<script setup lang="ts">
import { useInfiniteScroll, useScrollLock } from '@vueuse/core'
import { onScopeDispose, ref, watch } from 'vue'

const visible = defineModel<boolean>('visible', { default: false })
const rows = ref<{ id: number; name: string }[]>([])

// 只在当前弹层控制背景滚动，卸载时兜底解锁
const locked = useScrollLock(document.body, false)
watch(visible, (v) => {
  locked.value = v
})
onScopeDispose(() => {
  locked.value = false
})

// 列表触底加载：回调返回 Promise 才会维护 isLoading
const listEl = ref<HTMLElement>()
const page = ref(1)
const finished = ref(false)

const { isLoading, reset } = useInfiniteScroll(
  listEl,
  async () => {
    if (finished.value) return // 没有更多就不再请求
    const res = await api.list({ page: page.value + 1 })
    rows.value.push(...res.list)
    page.value += 1
    finished.value = res.list.length === 0
  },
  { distance: 120 },
)
</script>

<template>
  <div v-if="visible" class="modal">弹窗内容</div>
  <ul ref="listEl">
    <li v-for="r in rows" :key="r.id">{{ r.name }}</li>
  </ul>
  <p v-if="isLoading">加载中…</p>
  <p v-else-if="finished">没有更多了</p>
</template>
```
