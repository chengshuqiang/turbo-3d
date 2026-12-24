---
skill: vue3
title: v-else-if
category: 内置指令
names: [v-else-if]
summary: 连续条件渲染的中间分支，必须紧跟在 v-if 或上一个分支之后
---

# `v-else-if`

> 返回目录：[index.md](../index.md)

## 用途

在 `v-if` 链中声明中间条件分支，与 `v-if`、`v-else` 组合实现多分支渲染。
属于内置指令，本身不能独立使用，必须紧邻前一个条件分支。

## 何时使用 / 何时不用

- 用：三种以内的状态分支（加载中、空、有数据）。
- 用：按枚举值渲染不同区块。
- 用：条件互斥且结构相近的模板片段。
- 不用：分支超过三四个，改用 `<component :is>` 或映射表。
- 不用：需要「同时显示多个」的条件，用彼此独立的 `v-if`。

## 签名与返回值

```vue
<p v-if="status === 'loading'">加载中</p>
<p v-else-if="status === 'error'">失败</p>
<p v-else>完成</p>
```

无参数、无返回值；条件为真时渲染该分支，并把后续分支全部跳过。

| 参数 / 选项 | 类型           | 说明与默认值                          |
| ----------- | -------------- | ------------------------------------- |
| 表达式      | `boolean`      | 会按真值判断，非布尔值也会被转换      |
| 位置要求    | 紧邻前一个分支 | 中间不能有其他元素                    |
| 组合限制    | —              | 每个链最多一个 `v-if` 与一个 `v-else` |

## 使用规范

1. 必须紧跟 `v-if` 或上一个 `v-else-if`，中间插入其他元素会导致编译报错。
2. 条件按书写顺序求值，把命中概率高的分支放前面可以少算几次。
3. 复杂条件抽成 `computed`，模板里只写 `status === 'x'` 这类简单判断。
4. 分支数量控制在小范围，过多时用配置表 + `<component :is>` 更易维护。
5. 各分支建议加不同 `key`，避免 Vue 复用节点导致状态残留。
6. 与 `v-for` 不要写在同一元素，优先级容易误解。

## 反例

```vue
<!-- 错误：中间插入了其他元素，v-else-if 不生效并报编译错误 -->
<p v-if="a">A</p>
<span>分隔</span>
<p v-else-if="b">B</p>

<!-- 错误：缺少前面的 v-if，孤立的 v-else-if 无法编译 -->
<p v-else-if="b">B</p>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: 'idle' | 'loading' | 'error' | 'done' }>()

// 复杂判断收敛到 computed，模板保持简洁
const isBusy = computed(() => props.status === 'loading' || props.status === 'idle')
</script>

<template>
  <p v-if="isBusy" key="loading">加载中…</p>
  <p v-else-if="props.status === 'error'" key="error">加载失败</p>
  <p v-else-if="props.status === 'done'" key="done">加载完成</p>
  <p v-else key="empty">暂无数据</p>
</template>
```
