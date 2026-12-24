---
skill: ant-design-vue
title: Divider
category: 布局 Layout
names: [Divider]
summary: 内容分隔线，块级用默认水平线，行内元素间用 vertical，带文字标题时用 orientation 控制对齐。
---

# `Divider`

> 返回目录：[index.md](../index.md)

## 用途

在视觉上分隔两块内容或行内元素，解决信息黏连、层次不清的问题。视觉上是一条浅灰细线，可选带居中文字。

## 何时使用 / 何时不用

- 用：表单分组之间、列表项之间的水平分隔。
- 用：行内文本或多条链接之间的竖线分隔。
- 用：带标题的分区，如「高级设置」。
- 不用：需要明显的容器分区，改用 `Card`。
- 不用：只是制造间距，改用 `Space` 或 `margin`，避免过多线条。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                  | 默认值或注意事项      |
| ------------------- | --------------------------- | --------------------- |
| `type`              | `horizontal` / `vertical`   | 默认 `horizontal`     |
| `dashed`            | 布尔，虚线样式              | 弱分隔时使用          |
| `plain`             | 布尔，正文文字样式          | 带标题时弱化标题      |
| `orientation`       | `left` / `center` / `right` | 标题对齐位置          |
| `orientationMargin` | 数字或字符串，标题左边距    | 与 `orientation` 配合 |
| `#default`          | 分隔线中间的文字            | 仅水平模式生效        |

## 使用规范

1. 按需引入 `import { Divider } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `type="vertical"` 只在行内使用，且父级需要有明确高度（如 `Flex` 的 `align` 拉伸）。
3. 竖线分隔多个链接时优先用 `Space split`，语义一致且间距更易统一。
4. 一屏内线条数量要克制，超过三处改用间距与背景色区分层级。
5. 带标题的分隔线文字要简短，过长会挤压两侧线条。
6. 深色背景上线条颜色需继承主题 token，不要写死 `#f0f0f0`。

## 反例

```vue
<!-- 错误：vertical 用在了块级容器里，父级无高度导致竖线不可见 -->
<div>
  <a-divider type="vertical" />
  <span>说明</span>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { Divider } from 'ant-design-vue'
</script>

<template>
  <div>
    <p>基础信息</p>
    <!-- 带标题的分隔线，标题靠左 -->
    <a-divider orientation="left" plain>高级设置</a-divider>
    <p>行内分隔用 Space 的 split 更稳妥</p>
    <a-space>
      <template #split><a-divider type="vertical" /></template>
      <a>编辑</a>
      <a>复制</a>
    </a-space>
  </div>
</template>
```
