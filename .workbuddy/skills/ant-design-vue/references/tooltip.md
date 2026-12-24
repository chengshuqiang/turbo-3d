---
skill: ant-design-vue
title: Tooltip
category: 数据展示 Data Display
names: [Tooltip]
summary: 短提示用 title 配 placement，图标按钮必须加提示，移动端没有 hover，关键信息不能只放提示里。
---

# `Tooltip`

> 返回目录：[index.md](../index.md)

## 用途

在触发元素旁显示一句简短说明，解决图标含义不清、文本被截断无法查看的问题。视觉上是带箭头的小黑浮层。

## 何时使用 / 何时不用

- 用：纯图标按钮的含义说明。
- 用：表格单元格文本省略后的全文查看。
- 不用：需要放按钮、表单等交互内容，改用 `Popover`。
- 不用：需要用户必须阅读的说明，改用 `Alert` 或常驻文本。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                         | 默认值或注意事项     |
| ------------------ | ---------------------------------- | -------------------- |
| `title`            | 提示文案                           | 也可用 `#title` 插槽 |
| `placement`        | 弹出方向，如 `top` / `bottomRight` | 默认 `top`           |
| `trigger`          | `hover` / `focus` / `click`        | 默认 `hover`         |
| `open`             | 受控展开，配 `v-model:open`        | 需与校验联动时使用   |
| `color` / `arrow`  | 背景色 / 显示箭头                  | 语义区分时使用       |
| `#default`         | 触发元素                           | 必须能接收事件       |

## 使用规范

1. 按需引入 `import { Tooltip } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 文案控制在 20 字内且不加句号，超出改用 `Popover` 承载。
3. 触发元素需可聚焦（按钮或 `tabindex`），保证键盘用户也能看到提示。
4. 移动端没有 hover，关键信息不要只放在 Tooltip 里。
5. 表格省略文本的提示只在内容被截断时显示，避免每格都弹。
6. 不要在 `Tooltip` 里嵌套可点击元素，浮层关闭会导致点不到。

## 反例

```vue
<!-- 错误：提示里放了链接，鼠标移入浮层就关闭，链接点不到 -->
<a-tooltip title="查看详情请点击这里">
  <a-button>详情</a-button>
</a-tooltip>
```

## 示例

```vue
<script setup lang="ts">
import { Tooltip } from 'ant-design-vue'
import { QuestionCircleOutlined } from '@ant-design/icons-vue'

const text = '这是一段很长的说明文字，超过单元格宽度会被省略号截断'
</script>

<template>
  <!-- 图标按钮：提示 + 可聚焦，读屏也有 aria-label -->
  <a-tooltip title="帮助说明" placement="top">
    <a-button type="text" aria-label="帮助说明">
      <template #icon><question-circle-outlined /></template>
    </a-button>
  </a-tooltip>

  <!-- 文本截断：提示全文 -->
  <a-tooltip :title="text" placement="topLeft">
    <span
      style="display: inline-block; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
      >{{ text }}</span
    >
  </a-tooltip>
</template>
```
