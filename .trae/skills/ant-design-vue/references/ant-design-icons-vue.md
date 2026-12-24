---
skill: ant-design-vue
title: @ant-design/icons-vue
category: 组合式 API / Hooks
names: [@ant-design/icons-vue]
summary: 图标独立包的用法，按名称具名导入或动态渲染，尺寸走字号、颜色继承文字色以适配主题。
---

# `@ant-design/icons-vue`

> 返回目录：[index.md](../index.md)

## 用途

提供 ant-design-vue 的全量线性图标，解决界面功能可视化表达的问题。图标是 Vue 组件，输出内联 SVG，颜色继承 `currentColor`。

## 何时使用 / 何时不用

- 用：按钮、菜单、状态位需要图形辅助识别时。
- 用：图标名来自后端配置，需要按字符串动态渲染。
- 不用：品牌 Logo 等多色复杂图形，改用自有 SVG 资源。
- 不用：纯装饰图片，直接用 `<img>` 更省体积。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                           | 默认值或注意事项              |
| ------------------ | ------------------------------------ | ----------------------------- |
| 具名组件           | 如 `SearchOutlined` / `PlusOutlined` | 逐个导入，避免全量注册        |
| `:component`       | 传给 `a-icon` 的图标组件             | 动态图标场景使用              |
| `spin`             | 布尔，旋转动画                       | 加载类图标使用                |
| `rotate`           | 数字，旋转角度                       | 与 `spin` 不宜同时设置        |
| `style`            | 内联样式，常用 `fontSize`            | 尺寸不要用 `width` / `height` |

## 使用规范

1. 图标必须从 `@ant-design/icons-vue` 具名导入，不要 `import *` 全量注册。
2. 尺寸统一用 `font-size` 控制，写 `width/height` 会与行高不齐。
3. 颜色继承 `currentColor`，需要主题色时由父级文字色控制。
4. 动态图标维护名称到组件的映射表，禁止用字符串拼接 `import()`。
5. 纯图标按钮补 `aria-label`，图标本身对读屏无意义。
6. 图标与文字间距用 `Space` 或 `gap`，不要塞空格字符。

## 反例

```vue
<!-- 错误：全量注册图标，并用像素宽高控制尺寸 -->
<script setup lang="ts">
import * as Icons from '@ant-design/icons-vue'
</script>
```

## 示例

```vue
<script setup lang="ts">
import { Button } from 'ant-design-vue'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons-vue'

// 名称到组件的映射，集中维护便于后端下发
const iconMap: Record<string, any> = { search: SearchOutlined, plus: PlusOutlined }
</script>

<template>
  <a-space>
    <search-outlined style="font-size: 18px" />
    <a-button type="primary">
      <template #icon><plus-outlined /></template>
      新建
    </a-button>
    <a-icon :component="iconMap.search" />
  </a-space>
</template>
```
