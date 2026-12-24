---
skill: element-plus
title: Divider
category: 基础 / 布局 / 配置
names: [Divider]
summary: 内容分隔线，带文字的居中分隔用默认插槽，不要用它制造布局间距
---

# `Divider`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

在内容之间画一条分隔线，明确「这里属于不同区块」。可通过默认插槽在线上插入文字（如「或」「更多设置」），也可用 `direction="vertical"` 分隔行内的两个元素。

## 何时使用 / 何时不用

- 用：表单分组之间、卡片内容段落之间的语义分隔。
- 用：登录页「或使用其他方式登录」这类带文字的分隔。
- 用：行内两个紧凑元素之间（如面包屑中的「｜」）用垂直分隔线。
- 不用：只是想增加空白，间距用 `Space` 或 CSS `gap` / `margin`。
- 不用：需要视觉分区的容器边界，用 `Card` 或背景色区分。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                  | 默认值或注意事项                          |
| ------------------ | --------------------------- | ----------------------------------------- |
| `direction`        | `horizontal` / `vertical`   | 默认 `horizontal`；垂直时高度由父容器决定 |
| `content-position` | `left` / `center` / `right` | 仅在带文字时生效，默认 `center`           |
| `border-style`     | CSS `border-style` 值       | 默认 `solid`，虚线用 `dashed`             |
| `#default`         | 分隔线上的文字              | 内容要短（≤ 6 字），长了会压住线          |
| 垂直模式           | 高度依赖父级                | 父元素需有确定高度或 `display: flex`      |

## 使用规范

1. 分隔线只表达结构语义，禁止用它制造间距，间距交给 `Space` / `gap`。
2. `content-position` 仅在插槽有文字时才有意义，无文字时不要传。
3. 垂直分隔线必须在 `flex` 容器内使用并给父级确定高度，否则渲染不出线。
4. 分隔线不传递语义给读屏，重要分组应配合标题（`h3`）或 `Card` 的 `header`。
5. 同页分隔线样式统一（实线 / 虚线选一种），不要局部改颜色。
6. 与文字组合时文字要放在插槽里，不要手写 `<span>` 再配默认线，位置会偏移。

## 反例

```vue
<!-- 错误：用 Divider 制造上下间距；垂直分隔线放在没有高度的容器里看不见 -->
<div>
  <el-divider />
  <p>内容</p>
  <el-divider direction="vertical" />
</div>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
</script>

<template>
  <el-form label-width="88px">
    <el-form-item label="账号"><el-input placeholder="手机号 / 邮箱" /></el-form-item>
    <el-form-item label="密码"><el-input type="password" show-password /></el-form-item>
  </el-form>

  <!-- 带文字的分隔，表达「另一种登录方式」 -->
  <el-divider content-position="center">或</el-divider>

  <div class="oauth">
    <el-button>微信登录</el-button>
    <el-divider direction="vertical" />
    <el-button>企业微信</el-button>
  </div>
</template>
```
