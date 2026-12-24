---
skill: vueuse
title: useToggle
category: Browser 浏览器
names: [useToggle]
summary: 创建布尔开关并返回状态与切换函数，支持指定值与自定义取值集合
---

# `useToggle`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

返回 `[state, toggle]` 二元组：`state` 是布尔 ref，`toggle()` 在真/假之间切换，也接受显式值 `toggle(true)`。用于弹窗显隐、折叠面板、开关类交互，省掉手写取反函数。也支持自定义两个取值（如 `'on'` / `'off'`）做二态切换。

## 何时使用 / 何时不用

- 用：弹窗/抽屉/气泡的显隐开关。
- 用：折叠区块、密码明文切换。
- 用：需要把 `toggle` 直接当事件处理函数（`@click="toggle"`）。
- 不用：需要三态以上，用 `useCycleList`。
- 不用：状态需要持久化，用 `useStorage` + `useToggle` 组合，或自己写。
- 不用：纯粹由父组件控制的显隐，用 props + `emit`（`v-model:visible`）更合适。

## 签名与返回值

```ts
const [open, toggle] = useToggle(false)
toggle() // 取反
toggle(true) // 显式赋值
```

| 参数 / 选项    | 类型                  | 说明与默认值                       |
| -------------- | --------------------- | ---------------------------------- |
| `initialValue` | `T`                   | 初始值，默认为 `false`             |
| `options`      | `[T, T]`              | 自定义两个取值，如 `['on', 'off']` |
| 返回 `state`   | `Ref<T>`              | 当前值，可直接绑定 `v-model`       |
| 返回 `toggle`  | `(value?: T) => void` | 切换或赋指定值                     |

返回 `[state, toggle]`，均为普通 ref 与函数，无需清理。

## 使用规范

1. 用于 `v-model` 时直接把 `state` 绑上去，`toggle` 只用于按钮点击，混用会让状态来源不唯一。
2. 不要写 `@click="toggle(!open)"`：`state` 在模板里已自动解包，`open` 与 `!open` 结果相反，连点会乱；直接 `@click="toggle"` 或 `@click="toggle()"`。
3. 自定义取值时 `toggle()` 无参调用会在两个值间切换，传第三个值时会被接受，需要自己校验。
4. 用 `toggle` 作为事件处理器时注意 Vue 会把事件对象当参数传入：`@click="toggle"` 在 Vue 3 中传入的是 `MouseEvent`，会被当作 `value`，务必写成 `@click="toggle()"`。
5. 显隐类状态与动画配合时，关闭动画期间不要立刻卸载 DOM，用 `v-show` 或动画结束回调再卸载。
6. 弹窗显隐同时要锁滚动、恢复焦点，`useToggle` 只管理布尔值，副作用另写 `watch`。
7. SSR 安全：纯状态，无浏览器依赖；但用它控制首屏可见内容时要与服务端初始值一致。
8. 二态字符串（`'on' / 'off'`）与布尔混用时类型会变宽，别在同一状态上先传布尔再传字符串。

## 反例

```vue
<script setup lang="ts">
const [open, toggle] = useToggle(false)
</script>

<template>
  <!-- 错误：toggle 收到 MouseEvent 作为 value，状态被写成事件对象 -->
  <button @click="toggle">打开</button>

  <!-- 错误：手动取反，两次操作可能合并成一次 -->
  <button @click="toggle(!open)">打开</button>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { useToggle } from '@vueuse/core'
import { watch } from 'vue'

const [open, toggleOpen] = useToggle(false)

// 显隐副作用集中处理：锁滚动、恢复焦点
watch(open, (v) => {
  document.body.style.overflow = v ? 'hidden' : ''
})

// 自定义二态值：'list' / 'grid'
const [mode, toggleMode] = useToggle<'list' | 'grid'>(['list', 'grid'])
const viewMode = ref<'list' | 'grid'>('list')
watch(mode, (v) => {
  viewMode.value = v
})
</script>

<template>
  <button @click="toggleOpen()">{{ open ? '关闭弹窗' : '打开弹窗' }}</button>
  <button @click="toggleMode()">当前视图：{{ mode }}</button>

  <dialog v-if="open">
    <p>弹窗内容</p>
    <button @click="toggleOpen(false)">取消</button>
  </dialog>
</template>
```
