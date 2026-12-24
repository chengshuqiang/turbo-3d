---
skill: element-plus
title: Progress
category: 数据展示
names: [Progress]
summary: 进度条与环形进度，percentage 必须是 0~100 整数，status 表达成功或异常
---

# `Progress`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

用条形或环形图形表达一个任务的完成比例，例如上传进度、任务完成度、配额使用率。除了「多少」，还能通过 `status` 表达结果（成功 / 异常 / 警告）。

## 何时使用 / 何时不用

- 用：上传、导入、构建等有明确百分比的长任务。
- 用：仪表盘上的配额 / 容量使用率。
- 用：需要把「成功 / 失败」与进度一起表达时启用 `status`。
- 不用：不确定完成度、只能表达「进行中」，用 `v-loading` 或 `Skeleton`。
- 不用：多步骤流程的进度，用 `Steps`（含步骤语义）。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                          | 默认值或注意事项                             |
| ------------------ | ----------------------------------- | -------------------------------------------- |
| `percentage`       | 进度值                              | 必填，`0`~`100` 的数字，传小数 0~1 会显示 0% |
| `type`             | `line` / `circle` / `dashboard`     | 默认 `line`                                  |
| `status`           | `success` / `exception` / `warning` | 会覆盖进度颜色，适合表达结果                 |
| `stroke-width`     | 线条宽度（px）                      | 默认 `6`，环形默认更宽                       |
| `text-inside`      | 文字显示在条内                      | 默认 `false`，仅 `line` 生效且需足够高度     |
| `color`            | 自定义颜色，可传数组或函数          | 优先级高于默认主题色                         |
| `show-text`        | 是否显示百分比文字                  | 默认 `true`，空间紧张时可关闭                |
| `format`           | 自定义文字 `(percentage) => string` | 需要「3/8 步」这类文案时使用                 |

## 使用规范

1. `percentage` 必须是 `0~100` 的数字，禁止直接传 `0~1` 的比值，这是最常见的「永远 0%」原因。
2. 计算出的百分比要 `clamp` 到 `0~100` 并取整，接口返回 `-1` 或 `120` 会让组件显示异常。
3. `status` 一旦设为 `success` / `exception`，颜色会被覆盖，此时不要再叠加 `color`。
4. 上传 / 轮询进度时不要每毫秒更新一次，按 100~300ms 节流，避免频繁重渲染。
5. 环形进度必须给容器确定宽高，否则 `width` 与文字容易错位。
6. 进度条的语义需要可访问性兜底：纯图形进度请补 `aria-valuenow` 或同屏文字说明。

## 反例

```vue
<!-- 错误：接口返回 0~1 的比值直接传进去，永远显示 0% -->
<el-progress :percentage="loaded / total" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const loaded = ref(3)
const total = ref(8)

// 归一化到 0~100 的整数并做边界保护
const percentage = computed(() => {
  if (!total.value) return 0
  return Math.min(100, Math.max(0, Math.round((loaded.value / total.value) * 100)))
})

// 自定义文案：显示具体数量
const format = (p: number) => `${loaded.value} / ${total.value} 项（${p}%）`
</script>

<template>
  <el-progress :percentage="percentage" :stroke-width="10" :format="format" />
  <el-progress type="circle" :percentage="percentage" :width="100" status="success" />
</template>
```
