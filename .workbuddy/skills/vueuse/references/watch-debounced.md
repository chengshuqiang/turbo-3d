---
skill: vueuse
title: watchDebounced
category: Watch 监听
names: [watchDebounced, watchThrottled]
summary: 在监听回调上加防抖或节流，源高频变化时只执行一次或限频执行
---

# `watchDebounced` / `watchThrottled`

> VueUse（vueuse）· 分类：Watch 监听
> 返回目录：[index.md](../index.md)

## 用途

对标 `watch`，但把回调包裹进防抖/节流：源停止变化若干毫秒后才执行（`watchDebounced`），或在一个时间窗口内最多执行一次（`watchThrottled`）。用于输入搜索、窗口尺寸变化、筛选条件联动等高频源，避免每敲一个字就请求一次。

## 何时使用 / 何时不用

- 用：`input` 驱动的搜索、自动保存。
- 用：`useWindowSize` / `useScroll` 等高频源触发的重计算。
- 用：筛选条件多维联动，希望最后一次变化才请求。
- 不用：需要对"值"本身延迟，用 `refDebounced`。
- 不用：需要对某个普通函数防抖（事件回调），用 `useDebounceFn`。
- 不用：需要缓存请求结果，用 TanStack Query。

## 签名与返回值

```ts
const { stop, isPending } = watchDebounced(source, cb, { debounce: 300, maxWait: 1000 })
const { stop } = watchThrottled(source, cb, { throttle: 200 })
```

| 参数 / 选项                    | 类型                           | 说明与默认值                       |
| ------------------------------ | ------------------------------ | ---------------------------------- |
| `source`                       | `WatchSource \| WatchSource[]` | 同 `watch` 的源，可传数组与 getter |
| `options.debounce`             | `number`                       | 防抖毫秒，默认 `200`               |
| `options.maxWait`              | `number`                       | 最长等待，避免连续变化永不触发     |
| `options.throttle`             | `number`                       | 节流毫秒，默认 `200`               |
| `immediate` / `deep` / `flush` | —                              | 与原生 `watch` 语义一致            |

返回 `{ stop, isPending }`（`watchThrottled` 也有 `isPending`）。在组件或 `effectScope` 内自动停止，组件外调用需手动 `stop()`。

## 使用规范

1. 不要再套 `useDebounceFn`：`watchDebounced(..., useDebounceFn(fn, 300))` 会双重延迟，效果变成 600ms。
2. 默认不 `immediate`，首屏需要请求时显式 `{ immediate: true }`，否则初始值永远不会触发回调。
3. 连续高频变化时回调可能永远不执行，务必配 `maxWait` 兜底。
4. 回调是异步的，仍有竞态：旧请求可能后到覆盖新结果，需自己加序号或取消。
5. 在回调里改源本身（如回写格式化后的值）会再次触发，形成抖动，需要 `ignorableWatch` 或加比较判断。
6. 卸载时自动停止，但已排队的待执行回调不会执行，不要依赖它做"最后的清理"。
7. SSR 安全：`watch` 本身可在服务端运行，但防抖依赖定时器，服务端首帧不会触发回调，需注意水合时机。
8. `isPending` 可用于显示"输入中"提示，但别用它替代 loading 状态。

## 反例

```ts
// 错误：双重防抖，用户感知延迟翻倍
watchDebounced(
  keyword,
  useDebounceFn(() => api.search(keyword.value), 300),
  { debounce: 300 },
)

// 错误：未加 immediate，首屏进入页面不发起首次请求
watchDebounced(keyword, (kw) => api.search(kw), { debounce: 300 })
```

## 示例

```ts
import { watchDebounced, watchThrottled } from '@vueuse/core'
import { ref, watch } from 'vue'

const keyword = ref('')
const filters = ref({ status: '', type: '' })
const scrollY = ref(0)
const sticky = ref(false)
const rows = ref<Item[]>([])

let seq = 0

// 搜索：停止输入 300ms 后请求，最多等 1s；首屏也要拉一次
watchDebounced(
  [keyword, filters],
  async () => {
    const current = ++seq
    const res = await api.list({ keyword: keyword.value, ...filters.value })
    if (current !== seq) return // 丢弃过期响应
    rows.value = res.list
  },
  { debounce: 300, maxWait: 1000, immediate: true },
)

// 滚动：节流 200ms 后更新一次吸顶状态
watchThrottled(
  scrollY,
  (y) => {
    sticky.value = y > 60
  },
  { throttle: 200 },
)
```

```vue
<script setup lang="ts">
import { useScroll } from '@vueuse/core'
const { y } = useScroll(window)
watch(y, (v) => {
  scrollY.value = v
})
</script>
```
