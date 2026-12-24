---
skill: ant-design-vue
title: Segmented
category: 数据录入 Data Entry
names: [Segmented]
summary: 少量互斥视图切换用 v-model:value 配 options，等宽排列适合工具栏，选项超过 5 个改用 Tabs。
---

# `Segmented`

> 返回目录：[index.md](../index.md)

## 用途

在几个互斥视图或选项间快速切换，用分段控件形态替代一排按钮，解决工具栏空间紧张时的切换问题。视觉上是连体胶囊按钮组。

## 何时使用 / 何时不用

- 用：列表视图与卡片视图切换。
- 用：时间粒度切换（日/周/月）。
- 不用：切换会加载不同路由页面，改用 `Tabs`。
- 不用：选项超过 5 个或文案较长，改用 `Select`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                       | 默认值或注意事项        |
| ------------------ | -------------------------------- | ----------------------- |
| `value`            | 选中值，配 `v-model:value`       | 值类型与 `options` 一致 |
| `options`          | 字符串或 `{ label, value }` 数组 | 需要图标时用对象        |
| `block`            | 布尔，撑满父容器                 | 表单里常开启            |
| `size`             | `large` / `middle` / `small`     | 工具栏用 `small`        |
| `disabled`         | 布尔，禁用                       | 整组禁用                |
| `@change`          | 切换事件                         | 参数为选中值            |

## 使用规范

1. 按需引入 `import { Segmented } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 初始值必须在 `options` 中存在，否则没有任何项高亮。
3. 选项文案控制在 4 字以内，超长会被截断。
4. 需要图标时用对象形式或 `#label` 插槽，不要塞 emoji。

## 反例

```vue
<!-- 错误：初始值不在 options 中，页面上没有任何项处于选中态 -->
<script setup lang="ts">
const view = ref('grid')
const options = ['列表', '卡片']
</script>

<template>
  <a-segmented v-model:value="view" :options="options" />
</template>
```

## 示例

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'
import { Segmented } from 'ant-design-vue'

// 值是业务枚举，展示文案单独给出
const granularity = ref('day')
const options = [
  { label: '日', value: 'day' },
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
]
const page = ref(1)
// 切换粒度后回到第一页再请求
watch(granularity, () => (page.value = 1))
</script>

<template>
  <a-segmented v-model:value="granularity" :options="options" size="small" />
</template>
```
