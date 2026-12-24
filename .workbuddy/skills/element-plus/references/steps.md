---
skill: element-plus
title: Steps
category: 导航
names: [Steps, Step]
summary: 多步流程进度指示，active 从 0 开始计数，单项状态由父级 active 自动推导
---

# `Steps` / `Step`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

用带序号的节点展示一个多步流程当前进行到哪一步，例如「填写信息 → 确认订单 → 支付 → 完成」。视觉上是一排横向或纵向的圆点与连线，已完成、进行中、未开始用不同颜色区分，也支持 `simple` 紧凑模式。

## 何时使用 / 何时不用

- 用：分步表单、下单流程、审批流，需要让用户知道总步数与当前位置。
- 用：纵向表单步骤较多（超过 4 步），设 `direction="vertical"`。
- 用：页面空间紧张时用 `simple` 模式只显示一行文字进度。
- 不用：只是页内内容切换，改用 `Tabs`（Steps 表达的是流程进度，不是视图切换）。
- 不用：只展示线性日志时间轴，改用 `Timeline`。

## 关键 API

| 属性 / 事件 / 插槽             | 说明与取值                         | 默认值或注意事项                     |
| ------------------------------ | ---------------------------------- | ------------------------------------ |
| `active`                       | 当前步骤索引                       | 默认 `0`，从 0 开始计数              |
| `direction`                    | `horizontal` / `vertical`          | 默认 `horizontal`                    |
| `process-status`               | 当前步状态，`process` / `error` 等 | 默认 `process`，失败时设为 `error`   |
| `finish-status`                | 已完成步状态                       | 默认 `finish`，可用 `success` 更醒目 |
| `align-center`                 | 标题描述居中                       | 默认 `false`，横向步骤常用           |
| `@change`                      | 步骤切换 `(newVal, oldVal)`        | 可做埋点或强制回退校验               |
| `Step` `title` / `description` | 步骤标题与说明                     | 两者都建议填写，只有标题信息量不足   |
| `Step` `status`                | 单独覆盖该步状态                   | 一般交给父级 `active` 推导，慎用     |

## 使用规范

1. `active` 从 0 开始，写成 1 起始会整体偏移一格，最后一步永远完不成。
2. 步骤状态由父级 `active` 推导，禁止给大部分 `Step` 手写 `status`，混用后视觉自相矛盾。
3. 提交流程失败时必须把 `process-status` 设为 `error`，否则用户看到「进行中」却无法继续。
4. 步骤数控制在 3~5 步，超过 5 步考虑合并步骤或改 `simple` 模式，否则横向标题会换行拥挤。
5. 已完成步骤允许点击回退时，用 `@change` 或自定义头部，不要直接改 `active`，需先校验当前步。
6. 纵向 Steps 放在固定宽度容器内，避免连接线与描述文字错位。

## 反例

```vue
<!-- 错误：active 从 1 开始，导致第 1 步永远显示为未开始 -->
<el-steps :active="step">
  <el-step title="填写信息" />
  <el-step title="确认订单" />
  <el-step title="支付完成" />
</el-steps>
<!-- step 初始值为 1 -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const step = ref(0) // 从 0 开始
const submitting = ref(false)
const failed = ref(false)

async function next() {
  submitting.value = true
  failed.value = false
  try {
    // 真实项目：await api.submit()
    await new Promise((resolve) => setTimeout(resolve, 600))
    step.value += 1
  } catch {
    failed.value = true // 失败时当前步显示 error
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <el-steps
    :active="step"
    align-center
    :process-status="failed ? 'error' : 'process'"
    finish-status="success"
  >
    <el-step title="填写信息" description="收货人与地址" />
    <el-step title="确认订单" description="核对商品与金额" />
    <el-step title="完成" description="生成订单" />
  </el-steps>

  <div class="actions">
    <el-button :disabled="step === 0" @click="step -= 1">上一步</el-button>
    <el-button type="primary" :loading="submitting" :disabled="step >= 2" @click="next"
      >下一步</el-button
    >
  </div>
</template>
```
