---
skill: element-plus
title: ColorPicker
category: 表单（Form）
names: [ColorPicker]
summary: 颜色选择器，v-model 统一颜色格式，需要透明度时开 show-alpha 并前后端对齐
---

# `ColorPicker`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

让用户通过色板、拾色器或直接输入数值选择颜色，输出一个颜色字符串。常用于主题色配置、标签颜色、图表系列色等需要用户自定义外观的场景。

## 何时使用 / 何时不用

- 用：主题色 / 品牌色配置，需要用户自由取色。
- 用：标签、分类的颜色标记。
- 用：需要带透明度的颜色（`show-alpha`），如遮罩色。
- 不用：只能从固定几个色值里选，用 `Radio` 组配色块或 `Select`，能保证视觉体系一致。
- 不用：只为展示颜色，不需要交互时用普通色块样式。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项                             |
| ------------------ | ----------------------------- | -------------------------------------------- |
| `v-model`          | 颜色字符串                    | 格式由 `color-format` 决定，必须固定一种     |
| `show-alpha`       | 允许选择透明度                | 默认 `false`，开启后输出可能带 alpha         |
| `color-format`     | `hex` / `rgb` / `hsl` / `hsv` | 默认 `hex`，与后端存储格式保持一致           |
| `predefine`        | 预置颜色数组                  | 用于限制常用色，减少随手取色                 |
| `disabled`         | 禁用                          | 只读展示时可设 `false` 配 `:disabled="true"` |
| `@change`          | 确认选择后触发 `(value)`      | 适合在此落库 / 触发主题重算                  |
| `@active-change`   | 拖动过程中实时触发            | 高频触发，禁止在此发请求                     |

## 使用规范

1. 全站必须固定一种颜色格式（如 `#RRGGBB`），禁止 hex 与 rgba 混存，回显与对比都会出错。
2. 需要透明度时同时约定 alpha 表示方式（8 位 hex 或 `rgba()`），并在保存前归一化。
3. `@active-change` 是拖动中的高频事件，只能用于本地预览，禁止直接写库或请求。
4. 提供 `predefine` 常用色板，避免用户选出破坏对比度的颜色。
5. 颜色值参与计算（如亮度对比）前必须解析成统一格式，不要直接字符串比较。
6. 表单校验要校验颜色格式合法性（正则），不要只校验非空。

## 反例

```vue
<!-- 错误：拖动时实时保存，一次取色触发几十次写库 -->
<el-color-picker v-model="color" @active-change="(val) => api.saveTheme(val)" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const color = ref('#409EFF') // 统一存 #RRGGBB
const preset = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C']

// 归一化为 6 位小写 hex，保证存储一致
function normalize(value: string | null) {
  if (!value) return '#409EFF'
  return value.length > 7 ? value.slice(0, 7).toLowerCase() : value.toLowerCase()
}

async function onConfirm(value: string | null) {
  const normalized = normalize(value)
  color.value = normalized
  // 真实项目：await api.saveThemeColor(normalized)
  ElMessage.success(`主题色已更新为 ${normalized}`)
}
</script>

<template>
  <el-color-picker
    v-model="color"
    color-format="hex"
    :predefine="preset"
    :show-alpha="false"
    @change="onConfirm"
  />
</template>
```
