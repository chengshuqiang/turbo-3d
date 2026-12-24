---
skill: ant-design-vue
title: Typography
category: 通用 General
names: [Typography, Title/Text/Paragraph/Link]
summary: 语义化文本组件，标题用 Title 的 level，次要信息用 Text type="secondary"，长文用 Paragraph 加 ellipsis。
---

# `Typography` / `Title` / `Text` / `Paragraph` / `Link`

> 返回目录：[index.md](../index.md)

## 用途

以组件形式提供统一排版的标题、正文、强调与链接，解决手写标签导致字号与行高不统一的问题。视觉上是一套预设字号与字重的文本样式。

## 何时使用 / 何时不用

- 用：页面内标题层级、正文段落、强调与弱化文本。
- 用：长文本需要省略并支持展开。
- 用：需要复制或可编辑的文本块。
- 不用：只是想加粗一两个词，直接用 `<strong>` 更轻。
- 不用：富文本内容渲染，改用专门的富文本展示方案。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值                                          | 默认值或注意事项         |
| -------------------- | --------------------------------------------------- | ------------------------ |
| `Title.level`        | 1~5，对应不同字号                                   | 页面内保持层级唯一       |
| `Text.type`          | `secondary` / `success` / `warning` / `danger`      | 语义化弱化与强调         |
| `Text` 修饰          | `delete` / `underline` / `strong` / `code` / `mark` | 布尔属性                 |
| `Paragraph.ellipsis` | 布尔或配置 `{ rows, expandable }`                   | 长文截断用               |
| `copyable`           | 布尔或配置                                          | 显示复制按钮             |
| `editable`           | 布尔或配置                                          | 显示编辑入口             |
| `Link.href`          | 链接地址                                            | 外链加 `target="_blank"` |

## 使用规范

1. 按需引入 `import { Typography } from 'ant-design-vue'` 后使用 `Typography.Title` 等，或全量注册，二选一。
2. 页面内 `Title` 的 `level` 按层级递增，不要为了字号大小跳级使用。
3. 语义状态用 `type`，不要用 `style="color: red"` 覆盖，主题切换会失效。
4. `ellipsis` 加 `expandable` 时要给容器明确宽度，否则不触发截断。
5. `copyable` 的复制内容默认取文本节点，富内容需显式传 `text`。
6. 外链用 `Link` 并补 `rel="noopener noreferrer"`，避免安全风险。
7. `editable` 仅用于临时修改文案，业务数据修改仍应走表单与接口校验。

## 反例

```vue
<!-- 错误：为了字号跳级使用 Title level=1，且用内联样式代替语义 type -->
<a-typography-title :level="1" style="font-size: 14px; color: red">错误提示</a-typography-title>
```

## 示例

```vue
<script setup lang="ts">
import { Typography } from 'ant-design-vue'

const text = '这是一段很长的说明文字，默认只展示一行，点击展开后可以看到完整内容'
</script>

<template>
  <!-- 层级按顺序使用，语义状态用 type -->
  <a-typography-title :level="3">基础信息</a-typography-title>
  <a-typography-paragraph :ellipsis="{ rows: 1, expandable: true }">
    {{ text }}
  </a-typography-paragraph>
  <a-typography-text type="secondary">更新时间：2026-12-20</a-typography-text>
  <a-typography-text copyable :text="text">复制说明</a-typography-text>
</template>
```
