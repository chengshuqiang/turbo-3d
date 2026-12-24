---
skill: ant-design-vue
title: ColorPicker
category: 数据录入 Data Entry
names: [ColorPicker]
summary: 颜色选择器，v-model:value 输出颜色字符串，show-text 显示当前值，落库前固定 format 避免格式漂移。
---

# `ColorPicker`

> 返回目录：[index.md](../index.md)

## 用途

让用户通过调色面板或输入色值选择颜色，解决主题配置、标签配色等录入问题。视觉上显示当前颜色的方块触发器，点击后展开调色面板。

## 何时使用 / 何时不用

- 用：标签颜色、看板卡片配色、图表色系配置。
- 用：用户自定义主题色的设置页。
- 不用：颜色是固定枚举（红/黄/绿状态），改用 `Radio` 或 `Tag`。
- 不用：只是展示颜色，用带背景色的 `Tag`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                 | 默认值或注意事项           |
| ------------------ | -------------------------- | -------------------------- |
| `value`            | 颜色值，配 `v-model:value` | 字符串或颜色对象           |
| `showText`         | 布尔，触发器显示色值       | 模板写 `show-text`         |
| `format`           | 输出格式如 `hex` / `rgb`   | 不指定会随交互变化         |
| `allowClear`       | 布尔，允许清空             | 清空后是空字符串           |
| `presets`          | 预设色板数组               | 元素含 `label` 与 `colors` |
| `@changeComplete`  | 取色完成                   | 落库与请求用它             |

## 使用规范

1. 按需引入 `import { ColorPicker } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 明确 `format` 后不要再改，否则同一字段会出现 `#fff` 与 `rgb()` 两种格式。
3. 落库与请求监听 `@changeComplete`，`@change` 在拖拽过程中高频触发。
4. 透明度需求要显式约定，不支持透明度的字段关闭 alpha。
5. 与主题联动时把值写回 `ConfigProvider` 的 token，不要改组件样式。
6. 表单内用正则校验色值格式，防止空值与非法字符串入库。

## 反例

```vue
<!-- 错误：未指定 format，并用 @change 触发保存请求 -->
<a-color-picker v-model:value="color" @change="save" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ColorPicker } from 'ant-design-vue'

const color = ref('#1677ff')
const presets = [{ label: '推荐', colors: ['#1677ff', '#52c41a', '#faad14'] }]
// 用 changeComplete 落库，避免拖拽期间高频请求
const save = (val: string) => console.log('保存色值', val)
</script>

<template>
  <a-color-picker
    v-model:value="color"
    format="hex"
    show-text
    :presets="presets"
    @changeComplete="save"
  />
</template>
```
