---
skill: ant-design-vue
title: Icon
category: 通用 General
names: [Icon]
summary: 通用图标容器，用 component 传入图标组件动态渲染，尺寸走字号、颜色继承文字色以适配主题。
---

# `Icon`

> 返回目录：[index.md](../index.md)

## 用途

以统一方式渲染图标组件，解决图标来源动态（后端下发名称）时无法静态写标签的问题。视觉上就是一枚单色 SVG 图标，颜色随父级文字色。

## 何时使用 / 何时不用

- 用：图标名来自配置或接口，需要按字符串动态映射。
- 用：需要统一给图标加旋转、旋转角度等修饰。
- 用：需要自定义非 antd 图标的组件复用图标样式。
- 不用：图标固定，直接具名导入具体图标组件更清晰。
- 不用：需要多色品牌图标，改用自有 SVG 组件。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值         | 默认值或注意事项       |
| ------------------ | ------------------ | ---------------------- |
| `component`        | 图标组件或渲染函数 | 模板写 `:component`    |
| `spin`             | 布尔，旋转动画     | 加载中图标使用         |
| `rotate`           | 数字，旋转角度     | 与 `spin` 不宜同时设置 |
| `style`            | 内联样式           | 用 `fontSize` 控制尺寸 |
| `#default`         | 自定义 SVG 内容    | 内容需为单色路径       |

## 使用规范

1. 按需引入 `import { Icon } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 尺寸统一用 `font-size`/`fontSize`，不要设置 `width`/`height`，否则与行高不齐。
3. 颜色继承 `currentColor`，需要主题色时由父级 `color` 控制，不要写死十六进制。
4. 动态图标维护一张名称到组件的映射表，禁止用 `import()` 字符串拼接绕开打包分析。
5. 纯图标按钮补 `aria-label`，图标本身无可读文本。
6. 与文字并排时留出 8px 间距，用 `Space` 控制而不是空格字符。

## 反例

```vue
<!-- 错误：用宽高控制尺寸，且颜色写死，暗色主题下不可见 -->
<a-icon :component="iconMap[name]" style="width: 20px; height: 20px; color: #333" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Icon } from 'ant-design-vue'
import { SearchOutlined, LoadingOutlined } from '@ant-design/icons-vue'

// 名称到组件的映射，集中维护便于后端下发
const iconMap: Record<string, any> = { search: SearchOutlined, loading: LoadingOutlined }
const name = ref('search')
</script>

<template>
  <a-space>
    <!-- 尺寸走字号，颜色继承父级 -->
    <a-icon :component="iconMap[name]" style="font-size: 18px" />
    <a-icon :component="iconMap.loading" spin />
  </a-space>
</template>
```
