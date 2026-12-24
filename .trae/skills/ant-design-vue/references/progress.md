---
skill: ant-design-vue
title: Progress
category: 反馈 Feedback
names: [Progress]
summary: 进度展示用 percent（0~100）配 status 表达成功或失败，上传等场景用 successPercent 展示分段进度。
---

# `Progress`

> 返回目录：[index.md](../index.md)

## 用途

以条形或环形展示任务完成比例，解决长时间操作的进度感知问题。视觉上是填充式进度条或带百分比的圆环。

## 何时使用 / 何时不用

- 用：上传、导入、初始化等可量化进度的任务。
- 用：指标达成率的可视化（如配额使用率）。
- 用：需要在有限空间展示占比，用 `type="circle"`。
- 不用：仅表示「处理中」但无进度，改用 `Spin` 或 `Skeleton`。
- 不用：多指标对比，改用 `Statistic` 或图表。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                    | 默认值或注意事项          |
| ------------------ | --------------------------------------------- | ------------------------- |
| `percent`          | 进度百分比，0~100 的数字                      | 传 0~1 的小数不会自动换算 |
| `status`           | `normal` / `active` / `success` / `exception` | 失败用 `exception`        |
| `type`             | `line` / `circle` / `dashboard`               | 默认 `line`               |
| `showInfo`         | 布尔，是否显示数值                            | 需要自定义文案时关闭      |
| `strokeColor`      | 进度条颜色                                    | 优先用状态色，不写死色值  |
| `successPercent`   | 已成功部分的百分比                            | 展示分段进度时使用        |
| `#format`          | 自定义数值文本                                | 参数为 `percent`          |

## 使用规范

1. 按需引入 `import { Progress } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `percent` 必须是 0~100 的数值，后端返回比例时要乘 100 并做上下限夹取。
3. 出错时把 `status` 设为 `exception` 而非只改颜色，语义与图标会一起变化。
4. 进度值更新频繁时要节流，避免每帧都触发重渲染。
5. 圆环型进度不要同时显示过多，多处圆环会分散注意力。
6. 进度未知时不要伪造数值，改用 `Spin` 或不确定态文案。
7. 数值文案需要单位时用 `#format` 插槽，不要拼在 `percent` 里。

## 反例

```vue
<!-- 错误：percent 传 0~1 的小数，进度条几乎不显示；失败只改颜色 -->
<a-progress :percent="ratio" :stroke-color="ratio < 1 ? 'red' : '#52c41a'" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { Progress } from 'ant-design-vue'

const done = ref(30)
const failed = ref(false)
// 统一夹取到 0~100，避免小数与越界值
const percent = computed(() => Math.min(100, Math.max(0, done.value)))
</script>

<template>
  <a-progress
    :percent="percent"
    :status="failed ? 'exception' : percent === 100 ? 'success' : 'active'"
  />
  <a-progress type="circle" :percent="percent">
    <template #format="(p: number) => `${p}%`" />
  </a-progress>
</template>
```
