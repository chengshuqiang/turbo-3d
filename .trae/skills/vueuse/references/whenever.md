---
skill: vueuse
title: whenever
category: Watch 监听
names: [whenever, until]
summary: 条件成立时才执行副作用，或等待条件首次成立后继续后续流程
---

# `whenever` / `until`

> VueUse（vueuse）· 分类：Watch 监听
> 返回目录：[index.md](../index.md)

## 用途

`whenever(condition, fn)` 只在条件为真时执行回调，条件为假时自动跳过，省掉 `watch` 里满屏的 `if (!ready) return`。`until(condition)` 返回 Promise，等条件首次成立后 `resolve`，用于把"等待某个状态"写进同步流程（如等用户登录后再发请求）。

## 何时使用 / 何时不用

- 用：只有在"已登录 / 已初始化 / 已选中"时才响应的副作用。
- 用：需要按条件动态开关一段监听逻辑。
- 用：脚本或初始化流程中需要 `await` 某个状态就绪。
- 不用：需要监听值变化并处理新旧值，直接用 `watch`。
- 不用：需要取消等待与超时控制，自己用 `watch` + Promise 包装更可控（`until` 不提供取消）。
- 不用：条件恒为真的场景，直接写逻辑即可。

## 签名与返回值

```ts
const stop = whenever(ready, () => { sync() }, options?)
await until(ready)
```

| 参数 / 选项            | 类型                        | 说明与默认值                               |
| ---------------------- | --------------------------- | ------------------------------------------ |
| `condition`            | `WatchSource<boolean>`      | 判断条件，通常为 `computed` 或 ref         |
| `fn`                   | `(value, oldValue) => void` | 条件为真时执行的回调                       |
| `options.immediate`    | `boolean`                   | 条件当前已为真时是否立即执行，默认 `false` |
| `until` 的 `condition` | `WatchSource<boolean>`      | 等待的条件，`resolve` 时不传值             |

`whenever` 返回 `stop`；`until` 返回 `Promise<void>`（条件成立即 resolve），无取消能力。

## 使用规范

1. 条件为真期间每次变化都会再次执行，不是"只执行一次"，需要一次执行用 `watchOnce` 或加标记。
2. `immediate: false` 时若条件在挂载时已为真，回调不会执行，需要首屏生效就显式传 `true`。
3. `until` 没有超时与取消，条件永不成立时会一直挂起，关键流程要配 `Promise.race` 加超时。
4. `until` 在组件卸载后仍会等待（除非条件永远不再成立），避免在卸载后还持有大对象引用。
5. 条件尽量用 `computed` 而不是在回调里判断多个 ref，避免重复逻辑分散。
6. `whenever` 的回调里不要改条件本身，容易形成开关抖动。
7. SSR 安全：`whenever` 在服务端会建立 watch，`until` 在服务端可能因条件不成立而永远挂起，阻塞渲染。
8. 条件里涉及的异步数据要先有默认值，否则初始 `undefined` 会被当作 `false`。

## 反例

```ts
// 错误：never resolve，服务端渲染被阻塞
await until(() => typeof window !== 'undefined' && window.__READY__)

// 错误：以为 whenever 只执行一次，导致重复请求
whenever(visible, () => loadData(), { immediate: true })
```

## 示例

```ts
import { until, whenever } from '@vueuse/core'
import { computed, ref } from 'vue'

const token = ref<string | null>(null)
const initialized = ref(false)
const isReady = computed(() => Boolean(token.value) && initialized.value)

// 就绪后才同步，条件不成立时自动跳过
const stop = whenever(
  isReady,
  () => {
    syncRemote()
  },
  { immediate: true }, // 挂载时已就绪则立即执行
)

// 初始化流程：等登录与依赖都就绪再继续，带超时保护
async function bootstrap() {
  await Promise.race([
    until(isReady),
    new Promise((_, reject) => setTimeout(() => reject(new Error('初始化超时')), 10_000)),
  ])
  await loadUserData()
}

// 需要时停止监听
function teardown() {
  stop()
}
```

```vue
<script setup lang="ts">
const { stop } = whenever(isReady, () => {
  syncRemote()
})

onScopeDispose(stop) // 显式停止，避免组件外残留
</script>
```
