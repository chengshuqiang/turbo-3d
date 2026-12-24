---
skill: element-plus
title: Space
category: 基础 / 布局 / 配置
names: [Space]
summary: 行内元素统一间距容器，用 :size 统一控制，窄屏加 wrap，纵向用 direction
---

# `Space`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

在一组行内元素（按钮、标签、链接）之间统一插入间距，替代手写 `margin-left`。支持横向 / 纵向排列、自动换行、间距档位切换，是页面里保持间距一致的最简单手段。

## 何时使用 / 何时不用

- 用：一排按钮之间需要统一间距。
- 用：表单项内的标签、说明、链接组合。
- 用：窄屏需要自动换行（`wrap`）的按钮组。
- 不用：网格 / 两栏以上布局，用 CSS Grid 或 `el-row`。
- 不用：需要控制对齐与分配空间（如两端对齐），用 flex 布局。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                           | 默认值或注意事项                     |
| ------------------ | ---------------------------------------------------- | ------------------------------------ |
| `size`             | `small` / `default` / `large` 或数字、`[水平, 垂直]` | 默认 `small`，全站统一档位           |
| `direction`        | `horizontal` / `vertical`                            | 默认 `horizontal`                    |
| `wrap`             | 空间不足时换行                                       | 默认 `false`，按钮多的区域必须开启   |
| `alignment`        | 交叉轴对齐，如 `center` / `start`                    | 主要影响纵向排列时的水平对齐         |
| `fill`             | 子项是否撑满父容器                                   | 默认 `false`，纵向表单场景常用       |
| `#default`         | 子元素                                               | 每个子项会被包一层，选择器层级要注意 |

## 使用规范

1. 间距一律用 `:size`，禁止再给子元素手写 `margin`，两套间距叠加会错位。
2. 按钮可能换行时必须开 `wrap`，否则窄屏直接横向溢出被裁切。
3. `:size` 优先用档位（`small` / `default` / `large`）以便主题统一，自定义像素只在特殊场景使用。
4. `Space` 会给每个子元素包一层 `div`，需要精确控制 DOM 结构（如表格内）时改用 CSS `gap`。
5. 纵向排列 + 表单场景可配 `fill`，让子项占满宽度，避免宽度参差。
6. 只用于间距，不要用它做整体页面布局（高度、滚动、栅格），那是 `Layout` 的职责。

## 反例

```vue
<!-- 错误：手写 margin 拼接间距，最后一个按钮还多出了右边距 -->
<el-button style="margin-right: 8px">保存</el-button>
<el-button style="margin-right: 8px">取消</el-button>
<el-button style="margin-right: 8px">返回</el-button>
```

## 示例

```vue
<script setup lang="ts">
import { Search, Refresh } from '@element-plus/icons-vue'
</script>

<template>
  <!-- 一行工具按钮，窄屏自动换行 -->
  <el-space :size="12" wrap alignment="center">
    <el-button type="primary">新建</el-button>
    <el-button>导出</el-button>
    <el-button :icon="Refresh" aria-label="刷新">刷新</el-button>
  </el-space>

  <!-- 纵向排列 + 撑满宽度 -->
  <el-space direction="vertical" fill :size="16">
    <el-input placeholder="关键词" :prefix-icon="Search" clearable />
    <el-button type="primary" style="width: 100%">查询</el-button>
  </el-space>
</template>
```
