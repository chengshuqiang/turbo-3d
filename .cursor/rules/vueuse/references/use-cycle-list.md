---
skill: vueuse
title: useCycleList
category: Utilities 工具
names: [useCycleList]
summary: 在少量固定选项间循环切换，返回当前项、下标与前后切换方法
---

# `useCycleList`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

把一组固定选项包成可循环的状态：`next()` 到下一项、`prev()` 到上一项，首尾自动首尾相接，同时暴露 `state`（当前值）与 `index`（当前下标）。用于主题模式轮换、步骤指示器、轮播小圆点切换。

## 何时使用 / 何时不用

- 用：选项数量固定且需要首尾循环（三态主题、尺寸档位）。
- 用：只关心"下一个"，不想手写取模下标。
- 用：需要同时按值或按下标切换（`go`）。
- 不用：选项来自接口且会动态变化，下标会错位，改成自己维护 id 更稳。
- 不用：需要选中后不循环（到头即止），用普通 `ref` + 判断。
- 不用：单选项内的开合切换，用 `useToggle`。

## 签名与返回值

```ts
const { state, index, next, prev, go } = useCycleList(['light', 'dark', 'auto'])
```

| 参数 / 选项            | 类型                    | 说明与默认值                    |
| ---------------------- | ----------------------- | ------------------------------- |
| `list`                 | `MaybeRef<T[]>`         | 选项数组，传 ref 可在变化时更新 |
| `options.initialValue` | `T`                     | 初始选中项，默认取数组第一项    |
| `go`                   | `(i: number \| T) => T` | 按下标或按值跳转                |
| 返回值                 | `state: Ref<T>`         | 当前选项，可直接写入            |

返回 `state`（`Ref<T>`）、`index`（`Ref<number>`）、`next()` / `prev()` / `go()`（均返回切换后的值）。无需手动清理。

## 使用规范

1. 选项数组首尾不能有重复值，否则 `go(值)` 只能定位到第一个匹配项。
2. 列表在运行时会被追加/删除时索引会错位，必须同步重置 `state` 或改用稳定 id。
3. `state` 可被外部直接写入任意值，写入不在列表内的值会导致 `index` 为 `-1`。
4. 空数组时 `next()` / `prev()` 返回 `undefined`，使用前确保选项非空。
5. SSR 安全：纯状态工具，可放心在 `setup` 顶部调用，但不要在服务端写入并序列化到 HTML 造成水合差异。
6. 与持久化结合时用 `useStorage` 承载 `state`，不要分别存 index 与 value 两份。
7. 切换后的副作用（如加载主题 CSS）放在 `watch(state)` 中，不要塞进 `next()` 调用处，写法分散易漏。
8. 循环切换按钮要给出"当前是什么"的可读文本，纯图标轮换对键盘/读屏用户不友好。

## 反例

```ts
// 错误：选项会动态增多，下标错位后再切换跳错项
const { state, next } = useCycleList(items) // items 后续 push 新选项

// 错误：空数组上循环切换，得到 undefined 并渲染报错
const { next } = useCycleList([])
const v = next() // undefined
```

## 示例

```vue
<script setup lang="ts">
import { useCycleList, watch } from '@vueuse/core'
import { computed } from 'vue'

type Mode = 'light' | 'dark' | 'auto'
const { state, index, next, prev, go } = useCycleList<Mode>(['light', 'dark', 'auto'], {
  initialValue: 'auto',
})

const label = computed(() => ({ light: '浅色', dark: '深色', auto: '跟随系统' })[state.value])

// 切换后的副作用集中在这里
watch(state, (mode) => {
  document.documentElement.dataset.theme = mode
})

// 与其他入口联动：按值跳转
function selectByUser(mode: Mode) {
  go(mode)
}
</script>

<template>
  <div>
    <button @click="prev()">上一档</button>
    <span>{{ label }}（{{ index + 1 }}/3）</span>
    <button @click="next()">下一档</button>
  </div>
</template>
```
