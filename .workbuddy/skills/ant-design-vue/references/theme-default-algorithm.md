---
skill: ant-design-vue
title: theme.defaultAlgorithm
category: 组合式 API / Hooks
names: [theme.defaultAlgorithm, darkAlgorithm, compactAlgorithm]
summary: 主题算法通过 ConfigProvider 的 theme.algorithm 传入，可传数组叠加暗色与紧凑，切换后全站 token 重算。
---

# `theme.defaultAlgorithm` / `darkAlgorithm` / `compactAlgorithm`

> 返回目录：[index.md](../index.md)

## 用途

以算法方式批量生成设计 token，解决手写大量颜色变量才能实现暗色或紧凑模式的问题。算法接收种子 token，输出完整变量表。

## 何时使用 / 何时不用

- 用：应用需要明暗主题切换。
- 用：中后台需要整体紧凑化。
- 不用：只改主色等少量变量，直接在 `theme.token` 覆盖。
- 不用：只调整单个组件，用 `theme.components` 局部覆盖。

## 关键 API

| 属性 / 事件 / 插槽       | 说明与取值        | 默认值或注意事项     |
| ------------------------ | ----------------- | -------------------- |
| `theme.defaultAlgorithm` | 默认亮色算法      | 作为基础算法         |
| `theme.darkAlgorithm`    | 暗色算法          | 与默认算法一起传数组 |
| `theme.compactAlgorithm` | 紧凑算法          | 降低控件高度与间距   |
| `theme.algorithm`        | 算法或算法数组    | 顺序影响覆盖结果     |
| `theme.token`            | 自定义种子变量    | 如 `colorPrimary`    |
| `theme.components`       | 组件级 token 覆盖 | 粒度比全局更细       |

## 使用规范

1. 从 `ant-design-vue` 具名导入 `theme`，按需引入与全量注册二选一。
2. 暗色模式传数组 `[darkAlgorithm, compactAlgorithm]`，只传一个会丢失另一项效果。
3. 主题由响应式状态驱动，切换时只改变量，不要刷新页面。
4. 自定义 `token` 与算法同用时，算法会基于种子重新推导，注意覆盖顺序。

## 反例

```vue
<!-- 错误：主题状态非响应式，切换无效；数组也漏了基础算法 -->
<script setup lang="ts">
const dark = true
</script>

<template>
  <a-config-provider :theme="{ algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm }">
    <router-view />
  </a-config-provider>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { theme } from 'ant-design-vue'

// 主题状态响应式并持久化
const dark = ref(localStorage.getItem('theme') === 'dark')
const algorithm = computed(() =>
  dark.value
    ? [theme.darkAlgorithm, theme.compactAlgorithm]
    : [theme.defaultAlgorithm, theme.compactAlgorithm],
)
const toggle = () => {
  dark.value = !dark.value
  localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}
</script>

<template>
  <a-config-provider :theme="{ algorithm, token: { colorPrimary: '#1677ff' } }">
    <a-button @click="toggle">切换主题</a-button>
  </a-config-provider>
</template>
```
