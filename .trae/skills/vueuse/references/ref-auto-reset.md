---
skill: vueuse
title: refAutoReset
category: Reactivity 响应式
names: [refAutoReset, refDebounced, refThrottled, refDefault, refWithControl]
summary: 提供自动复位、防抖、节流、默认值兜底与手动控制写入的 ref 变体
---

# `refAutoReset` / `refDebounced` / `refThrottled` / `refDefault` / `refWithControl`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

一组"带行为"的 `ref`：`refAutoReset` 写入后若干毫秒自动回默认值（提示语、复制成功态）；`refDebounced` / `refThrottled` 产出延迟或限流的只读副本（搜索输入）；`refDefault` 给可能为空的源兜底；`refWithControl` 提供可暂停追踪、只读 peek 的受控 ref。

## 何时使用 / 何时不用

- 用：提示文案、复制成功标记需要 N 秒后自动消失，用 `refAutoReset`。
- 用：搜索框输入需要防抖后再请求，用 `refDebounced`。
- 用：滚动位置、拖拽坐标需要节流输出，用 `refThrottled`。
- 用：可空的外部 props / store 字段需要默认值，用 `refDefault`。
- 不用：需要 Promise 结果的延迟，改用 `computedAsync`。
- 不用：函数级别防抖，改用 `useDebounceFn`（`refDebounced` 只处理值）。
- 不用：需要真正的缓存与失效控制，改用 `useMemoize`。

## 签名与返回值

```ts
const tip = refAutoReset('', 2000) // tip.reset()
const kw = refDebounced(keyword, 300) // ComputedRef<string>
const y = refThrottled(scrollY, 100) // ComputedRef<number>
const name = refDefault(source, '未命名') // ComputedRef<string>
const ctrl = refWithControl(0) // ctrl.peek() / ctrl.set()
```

| 参数 / 选项    | 类型      | 说明与默认值                                        |
| -------------- | --------- | --------------------------------------------------- |
| `afterMs`      | `number`  | `refAutoReset` 的复位延时，默认 10000 毫秒          |
| `delay`        | `number`  | 防抖/节流间隔，默认 200 毫秒                        |
| `trailing`     | `boolean` | `refThrottled` 是否在间隔末尾再触发，默认 `true`    |
| `defaultValue` | `T`       | `refDefault` 在源为 `null` / `undefined` 时返回的值 |

`refAutoReset` 返回可写 `ref`（带 `reset()`）；`refDebounced` / `refThrottled` / `refDefault` 返回只读 `ComputedRef`；`refWithControl` 返回带 `peek` / `set` / `untracked` / `reset` 的可写 ref。

## 使用规范

1. `refDebounced` 初始值等于源的初始值且不会立刻触发 downstream，首屏要请求请给 `watch` 加 `{ immediate: true }`。
2. `refDebounced` / `refThrottled` 是只读的，写它不会回传源 ref，需要写请改源。
3. `refAutoReset` 每次写入都会重置计时器，连续写入会不断推后复位时间，注意语义是否符合预期。
4. `refAutoReset` 在组件外创建时定时器不会自动清理，需在 `effectScope` 内或手动 `reset()`。
5. `refDefault` 只兜底 `null` / `undefined`，`0`、`''`、`false` 会原样返回，别拿它做"空串兜底"。
6. `refWithControl` 的 `peek()` 读取不建立依赖，适合在 `watch` 里读值但不希望造成循环依赖。
7. SSR 安全：都是纯响应式工具，但不要用它们包裹服务端渲染不可用的值（如 `window.scrollY`）。
8. 防抖延迟与接口耗时叠加会放大感知延迟，交互型输入建议 200~300ms，不要与 `watchDebounced` 重复包两层。

## 反例

```ts
// 错误：给 refDebounced 赋值想反写源，源不会变
const kw = refDebounced(keyword, 300)
kw.value = 'reset' // keyword 仍是旧值

// 错误：refDefault 兜底空字符串，'' 不是 null，仍然返回 ''
const title = refDefault(rawTitle, '未命名')
```

## 示例

```vue
<script setup lang="ts">
import { refAutoReset, refDebounced } from '@vueuse/core'
import { ref, watch } from 'vue'

const keyword = ref('')
const debouncedKeyword = refDebounced(keyword, 300)

// 提示语 2 秒后自动清空
const tip = refAutoReset('', 2000)

// 首屏也要请求，必须 immediate
watch(
  debouncedKeyword,
  (kw) => {
    if (!kw) return
    api.search(kw).catch(() => {
      tip.value = '搜索失败'
    })
  },
  { immediate: true },
)
</script>

<template>
  <input v-model="keyword" placeholder="搜索" />
  <span v-if="tip" class="tip">{{ tip }}</span>
</template>
```
