---
skill: element-plus
title: Icon
category: 基础 / 布局 / 配置
names: [Icon]
summary: 图标容器，包裹 icons-vue 的图标组件，尺寸与颜色由 el-icon 统一控制
---

# `Icon`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

为 `@element-plus/icons-vue` 提供的 SVG 图标套一层统一容器，负责尺寸、颜色继承与垂直对齐。图标本身是独立组件，必须放在 `el-icon` 内才能跟随字号与文字颜色。

## 何时使用 / 何时不用

- 用：按钮、菜单、输入框前后缀里的功能图标。
- 用：需要图标跟随文字颜色与字号变化（继承 `currentColor`）。
- 用：需要统一图标大小（`:size`）与旋转 / 加载动画。
- 不用：需要多色图标（品牌 logo、插画），用 SVG 或 `img`。
- 不用：作为唯一按钮内容却不给文字说明，纯图标必须配 `aria-label`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                   | 默认值或注意事项                        |
| ------------------ | ---------------------------- | --------------------------------------- |
| `size`             | 图标尺寸，如 `16` 或 `1.2em` | 默认继承父级字号                        |
| `color`            | 图标颜色                     | 默认 `currentColor`，推荐靠 CSS 继承    |
| `#default`         | 图标组件                     | 必须是 `icons-vue` 里的组件，不要塞文本 |
| 全局注册           | 图标可全局注册               | 按需引入时仍建议显式 import 以便摇树    |

## 使用规范

1. 图标必须显式 `import` 自 `@element-plus/icons-vue`，或在应用入口统一注册，不要依赖模板里的未定义组件。
2. 纯图标按钮 / 链接必须加 `aria-label` 并提供 `Tooltip`，图形对读屏用户无意义。
3. 尺寸优先用 `:size` 或父级字号控制，禁止在内部 `svg` 上写 `width/height` 覆盖。
4. 颜色用 `color` 或 CSS `color` 继承，禁止写 `fill` 覆盖内部 `path`，主题切换会失效。
5. 图标与文字间距用 `class="el-icon--right"` / `el-icon--left` 或 `Space`，不要手写 `margin`。
6. 首屏大量图标建议按需引入并按路由拆分，全量注册会显著增大包体。

## 反例

```vue
<!-- 错误：直接改内部 svg 尺寸与填充，主题切换后图标颜色错乱 -->
<el-icon>
  <Search style="width: 40px; fill: #f00" />
</el-icon>

<!-- 错误：纯图标按钮没有可访问名称 -->
<el-button :icon="Delete" />
```

## 示例

```vue
<script setup lang="ts">
import { Search, Delete } from '@element-plus/icons-vue'
</script>

<template>
  <!-- 尺寸由 el-icon 统一控制，颜色继承文字色 -->
  <el-icon :size="18"><Search /></el-icon>

  <!-- 纯图标按钮必须有 aria-label -->
  <el-button type="danger" plain :icon="Delete" aria-label="删除该记录" />

  <!-- 图标 + 文字，间距用内置类名 -->
  <el-button type="primary">
    <el-icon><Search /></el-icon>
    <span>搜索</span>
  </el-button>
</template>
```
