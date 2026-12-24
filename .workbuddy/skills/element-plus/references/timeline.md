---
skill: element-plus
title: Timeline
category: 数据展示
names: [Timeline, TimelineItem]
summary: 垂直时间轴，按时间倒序展示操作日志，type 与 timestamp 表达状态与时刻
---

# `Timeline` / `TimelineItem`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

用一条竖线串起按时间排列的事件节点，每个节点可带时间戳、状态颜色与自定义内容。适合审批记录、操作日志、订单状态流转这类「按时间顺序发生」的信息。

## 何时使用 / 何时不用

- 用：操作日志、审批流转记录，按时间倒序展示。
- 用：需要给每个节点标注状态（成功 / 失败 / 警告）。
- 用：节点内容较长，需要多行说明。
- 不用：表达流程进度与「当前到第几步」，用 `Steps`。
- 不用：只需要几条带图标的信息，用列表 + `Icon` 更轻。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值                                            | 默认值或注意事项                      |
| -------------------------- | ----------------------------------------------------- | ------------------------------------- |
| `TimelineItem` `timestamp` | 时间文案                                              | 建议传已格式化字符串，避免时区问题    |
| `TimelineItem` `placement` | `top` / `bottom`                                      | 时间戳相对节点的位置                  |
| `TimelineItem` `type`      | `primary` / `success` / `warning` / `danger` / `info` | 表达节点状态                          |
| `TimelineItem` `color`     | 自定义节点颜色                                        | 覆盖 `type`，暗色主题需自行保证对比度 |
| `TimelineItem` `hollow`    | 空心节点                                              | 用于「未发生 / 计划中」的节点         |
| `TimelineItem` `size`      | `normal` / `large`                                    | 需要视觉强调的节点用 `large`          |
| `Timeline` `reverse`       | 倒序排列                                              | 默认 `false`；最新在前的场景开启      |
| `#dot` / `#default`        | 自定义节点 / 内容                                     | `#dot` 放图标，`#default` 放多行说明  |

## 使用规范

1. 节点顺序必须与业务一致：日志类通常最新在前，用 `reverse` 或直接按时间倒序渲染，不要两边都处理。
2. `timestamp` 传已格式化的字符串（`YYYY-MM-DD HH:mm`），不要传 `Date` 对象或时间戳数字。
3. `type` 必须有固定映射（成功绿、失败红），不要为「好看」随意上色。
4. 长文本要允许换行并限制宽度，`TimelineItem` 内容区默认在一行里挤，需要 CSS 控制最大宽度。
5. 节点数量多时（> 50）要做分页或折叠，长列表一次性渲染会拖慢首屏。
6. 时间倒序时首个节点建议加 `size="large"` 或 `hollow` 区分「当前状态」与「历史记录」。

## 反例

```vue
<!-- 错误：把 Date 对象直接塞给 timestamp，显示成不可读的默认序列化结果 -->
<el-timeline>
  <el-timeline-item v-for="log in logs" :key="log.id" :timestamp="log.createdAt">...</el-timeline-item>
</el-timeline>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

type Log = { id: string; action: string; operator: string; createdAt: string; ok: boolean }
const props = defineProps<{ logs: Log[] }>()

// 倒序：最新的记录在最前
const ordered = computed(() =>
  [...props.logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)
</script>

<template>
  <el-timeline>
    <el-timeline-item
      v-for="(log, index) in ordered"
      :key="log.id"
      :timestamp="log.createdAt"
      placement="top"
      :type="log.ok ? 'success' : 'danger'"
      :size="index === 0 ? 'large' : 'normal'"
    >
      <p class="action">{{ log.action }}</p>
      <p class="operator">操作人：{{ log.operator }}</p>
    </el-timeline-item>
  </el-timeline>
</template>
```
