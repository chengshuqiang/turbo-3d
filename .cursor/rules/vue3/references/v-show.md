---
skill: vue3
title: v-show
category: 内置指令
names: [v-show]
summary: 通过切换 display 控制显隐，保留 DOM 与组件状态
---

# `v-show`

> 返回目录：[index.md](../index.md)

## 用途

通过内联 `display: none` 控制元素显隐，元素始终保留在 DOM 中，组件实例不会被销毁。
属于内置指令，适合频繁切换的显隐场景，与 `v-if` 的销毁重建形成对比。

## 何时使用 / 何时不用

- 用：频繁切换的提示条、下拉面板、折叠区域。
- 用：希望保留内部状态（滚动位置、输入内容、组件实例）。
- 用：切换代价高但只需要隐藏的场景。
- 不用：条件不常变且需要真正销毁的状态重置，用 `v-if`。
- 不用：初始就不该渲染的重组件，`v-show` 仍会挂载与初始化，用 `v-if`。

## 签名与返回值

```vue
<div v-show="visible">内容</div>
```

无返回值；为假时设置内联 `display: none`，为真时移除该内联样式。

| 参数 / 选项     | 类型           | 说明与默认值                     |
| --------------- | -------------- | -------------------------------- |
| 表达式          | `boolean`      | 按真值判断                       |
| 实现方式        | 内联 `display` | 会覆盖元素自身或样式的 `display` |
| 与 `<template>` | 不支持         | 不能用在 `<template>` 上         |

## 使用规范

1. 元素始终会被挂载，内部请求、定时器、第三方初始化都会执行，重组件不要用它偷懒。
2. 内联样式优先级高，会覆盖样式表中的 `display`，需要恢复原显示类型时注意副作用。
3. 不能用于 `<template>`，多节点批量显隐改用外层容器包裹。
4. 不触发组件的 `onMounted` / `onUnmounted`，依赖这些钩子的逻辑不会因显隐而执行。
5. 与 `Transition` 配合只在 CSS 层面生效，JS 钩子行为与 `v-if` 不同。
6. 初始值为 `false` 时不会渲染内容直到切换，但组件仍会创建。

## 反例

```vue
<!-- 错误：重组件用 v-show 隐藏，实际仍会初始化并占资源 -->
<HeavyChart v-show="tab === 'chart'" />

<!-- 错误：用在 template 上，指令无效 -->
<template v-show="visible"><span>A</span></template>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
const keyword = ref('')

function toggle() {
  // 频繁切换用 v-show，输入框内容会被保留
  visible.value = !visible.value
}
</script>

<template>
  <button type="button" @click="toggle">展开筛选</button>

  <!-- 保留 DOM 与输入状态，切换只改 display -->
  <div v-show="visible" class="filter">
    <input v-model="keyword" placeholder="输入关键词" />
  </div>
</template>

<style scoped>
.filter {
  display: flex;
  gap: 8px;
}
</style>
```
