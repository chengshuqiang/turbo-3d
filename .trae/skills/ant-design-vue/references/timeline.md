---
skill: ant-design-vue
title: Timeline
category: 数据展示 Data Display
names: [Timeline]
summary: 时间轴展示操作日志或流程节点，用 items 配置内容并按时间倒序排列，长列表要限制条数或分页。
---

# `Timeline`

> 返回目录：[index.md](../index.md)

## 用途

按时间顺序展示一组事件（操作日志、审批节点、版本记录），解决「何时发生了什么」的串行信息展示。视觉上是竖线加节点，每个节点带时间与描述。

## 何时使用 / 何时不用

- 用：审批流程的历史节点。
- 用：操作日志、变更记录。
- 用：版本发布记录。
- 不用：流程还剩几步没走完，改用 `Steps` 表达当前进度。
- 不用：纯数据列表无时间维度，改用 `List`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                  | 默认值或注意事项     |
| ------------------ | ------------------------------------------- | -------------------- |
| `items`            | 节点数组，含 `color` / `label` / `children` | 推荐写法             |
| `color`            | 节点颜色，如 `blue` / `red` / `green`       | 表达成功失败语义     |
| `label`            | 节点左侧时间或标题                          | 位置随 `mode` 变化   |
| `mode`             | `left` / `right` / `alternate`              | 默认以安装版本为准   |
| `pending`          | 末尾待办节点内容                            | 表示后续还有事件     |
| `#pending`         | 待办节点插槽                                | 需要自定义样式时使用 |
| `Timeline.Item`    | 子元素写法                                  | 与 `items` 二选一    |

## 使用规范

1. 按需引入 `import { Timeline } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `items` 与 `Timeline.Item` 只能选一种写法，混用会导致顺序错乱。
3. 日志类数据统一按时间倒序展示，最新事件在最上方，并在接口层排序。
4. 节点 `color` 与业务状态建立映射，不要只靠颜色传达成功失败，需配文字说明。
5. 日志量大时要分页或限制条数（如默认 20 条），无限追加会拖慢渲染。
6. 时间格式全站统一，包含时区信息或统一转本地时间。
7. 未完成流程用 `pending` 表达，而不是伪装成已完成节点。

## 反例

```vue
<!-- 错误：items 与子元素混用，且颜色代表失败却没有文字说明 -->
<a-timeline :items="[{ color: 'red', children: '提交' }]">
  <a-timeline-item>审核</a-timeline-item>
</a-timeline>
```

## 示例

```vue
<script setup lang="ts">
import { Timeline } from 'ant-design-vue'

// 接口已按时间倒序返回，最新在最上
const items = [
  { color: 'green', label: '2026-12-20 10:00', children: '审核通过' },
  { color: 'red', label: '2026-12-19 15:20', children: '审核驳回：材料不全' },
  { color: 'blue', label: '2026-12-19 09:00', children: '提交申请' },
]
</script>

<template>
  <a-timeline :items="items" mode="left">
    <!-- 未完成节点用 pending 表达 -->
    <template #pending>等待财务复核</template>
  </a-timeline>
</template>
```
