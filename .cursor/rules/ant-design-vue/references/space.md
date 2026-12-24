---
skill: ant-design-vue
title: Space
category: 布局 Layout
names: [Space]
summary: 行内元素间距统一用 Space 的 size，方向用 direction 控制，竖向排列不要靠插入 br 或空 div。
---

# `Space`

> 返回目录：[index.md](../index.md)

## 用途

为一组行内元素设置统一间距，解决手写 `margin` 导致首尾多余空白与间距不一致的问题。视觉上只是间距容器，不产生额外装饰。

## 何时使用 / 何时不用

- 用：按钮组、标签组、图标与文字组合。
- 用：表单底部的操作按钮对。
- 不用：需要两列对齐或换行控制，改用 `Flex` 或 `Grid`。
- 不用：需要紧贴拼接（输入框加按钮），改用 `Space.Compact`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                              | 默认值或注意事项                 |
| ------------------ | --------------------------------------- | -------------------------------- |
| `size`             | `small` / `middle` / `large` 或数字     | 可传数组分别设横纵间距           |
| `direction`        | `horizontal` / `vertical`               | 竖向排列用 `vertical`            |
| `align`            | `start` / `end` / `center` / `baseline` | 竖向排列时的对齐                 |
| `wrap`             | 布尔，允许换行                          | 窄屏按钮组必须开启               |
| `split`            | 分隔元素                                | 用于加竖线等分隔符               |
| `#split`           | 分隔符插槽                              | 常放 `a-divider type="vertical"` |

## 使用规范

1. 按需引入 `import { Space } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 间距统一由 `size` 控制，不要在子元素上再写 `margin`，否则间距叠加。
3. 按钮组在窄屏会换行，明确设置 `wrap` 并给父级明确宽度。
4. 竖向排列用 `direction="vertical"`，不要插 `<br>` 或空 `div`。
5. 需要竖线分隔用 `#split` 插槽，不要手工插入文本竖线。
6. `Space` 只管间距不管宽度，需要等宽撑满时用 `Flex` 加 `flex: 1`。

## 反例

```vue
<!-- 错误：一边用 Space 一边给子元素写 margin，间距重复叠加 -->
<a-space :size="8">
  <a-button style="margin-right: 8px">取消</a-button>
  <a-button type="primary">确定</a-button>
</a-space>
```

## 示例

```vue
<script setup lang="ts">
import { Space } from 'ant-design-vue'
</script>

<template>
  <!-- 横纵间距分别设置，窄屏允许换行 -->
  <a-space :size="[12, 8]" wrap>
    <a-button>取消</a-button>
    <a-button type="primary">保存</a-button>
    <a-button type="link">查看日志</a-button>
  </a-space>

  <!-- 竖线分隔用 split 插槽 -->
  <a-space>
    <template #split><a-divider type="vertical" /></template>
    <a>编辑</a>
    <a>复制</a>
  </a-space>
</template>
```
