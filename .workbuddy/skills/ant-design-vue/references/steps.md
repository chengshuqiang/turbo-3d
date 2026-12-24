---
skill: ant-design-vue
title: Steps
category: 导航 Navigation
names: [Steps]
summary: 流程进度用 current 控制当前步（从 0 开始），异常步骤给该步 status="error"，步骤内容用 items 配置。
---

# `Steps`

> 返回目录：[index.md](../index.md)

## 用途

展示多步骤流程的当前位置与完成情况，解决长流程中用户迷失的问题。视觉上是带序号的横向或纵向步骤条。

## 何时使用 / 何时不用

- 用：分步表单、审批流程、订单状态流转。
- 用：需要展示历史节点的完成时间。
- 不用：仅展示进度百分比，改用 `Progress`。
- 不用：页内视图切换，改用 `Tabs`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                              | 默认值或注意事项              |
| ------------------ | --------------------------------------- | ----------------------------- |
| `current`          | 当前步骤索引                            | 从 0 开始，注意与后端序号换算 |
| `items`            | 含 `title` / `description` / `status`   | 推荐写法                      |
| `status`           | `wait` / `process` / `finish` / `error` | 也可在单步上覆盖              |
| `direction`        | `horizontal` / `vertical`               | 移动端建议纵向                |
| `size`             | `default` / `small`                     | 卡片内用 `small`              |
| `@change`          | 点击步骤切换                            | 仅可点击步骤时触发            |

## 使用规范

1. 按需引入 `import { Steps } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `current` 从 0 开始，后端返回 1 起序号必须换算，否则永远差一步。
3. 失败时给对应步骤 `status: 'error'`，不要只是停在原步且无提示。
4. 步骤数超过 6 个改用纵向或 `size="small"`，横向会挤压换行。
5. 是否允许点击回退要明确，允许时在 `@change` 里做前置校验。
6. 标题保持短语，详细说明放 `description`，避免标题折行。

## 反例

```vue
<!-- 错误：后端返回 1 起的序号直接赋值，第一步就显示已完成 -->
<script setup lang="ts">
const current = ref(1) // 后端 step=1 表示第一步
</script>

<template>
  <a-steps :current="current" :items="items" />
</template>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { Steps } from 'ant-design-vue'

// 后端 1 起序号，这里换算成 0 起索引
const stepFromApi = ref(2)
const current = computed(() => stepFromApi.value - 1)

const items = [
  { title: '填写信息' },
  { title: '确认订单' },
  { title: '完成支付', description: '支付后 30 分钟内发货' },
]
</script>

<template>
  <a-steps :current="current" :items="items" size="small" />
</template>
```
