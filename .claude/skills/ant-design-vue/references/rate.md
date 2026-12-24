---
skill: ant-design-vue
title: Rate
category: 数据录入 Data Entry
names: [Rate]
summary: 星级评分用 v-model:value 绑定数值，支持半星与自定义字符，只读展示时用 disabled 而不是去掉事件。
---

# `Rate`

> 返回目录：[index.md](../index.md)

## 用途

用星级表达打分或满意度，解决主观评价的轻量录入问题。视觉上是一排可点亮的星星，可显示文字说明。

## 何时使用 / 何时不用

- 用：用户对商品、服务的满意度评价。
- 用：表单中的主观评分字段。
- 用：只读展示平均分，配 `disabled`。
- 不用：需要精细数值（如 1~100），改用 `Slider` 或 `InputNumber`。
- 不用：选项之间无程度递进关系，改用 `Radio`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值               | 默认值或注意事项         |
| ------------------ | ------------------------ | ------------------------ |
| `value`            | 分值，配 `v-model:value` | 数字，清空时为 0         |
| `count`            | 星星总数                 | 默认 5                   |
| `allowHalf`        | 布尔，允许半星           | 模板写 `allow-half`      |
| `character`        | 自定义字符或图标         | 需要品牌化图标时使用     |
| `tooltips`         | 每个分值对应的说明文案   | 数组长度与 `count` 一致  |
| `disabled`         | 布尔，只读               | 只读展示用它可以保留样式 |
| `@change`          | 分值变化                 | 只读态不会触发           |

## 使用规范

1. 按需引入 `import { Rate } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 只读展示用 `disabled`，不要用 CSS `pointer-events: none`，否则样式不统一。
3. 分值字段为 0 时要明确语义（未评分），后端与前端约定一致，避免当成 1 星。
4. `allow-half` 开启后值可能带 `.5`，数据库字段要能存小数。
5. 用 `tooltips` 补充每个档位的文字解释，降低用户理解成本。
6. 表单内配合 `rules` 校验必填，0 值需显式拦截。
7. 自定义 `character` 时保持尺寸一致，避免行高跳动。

## 反例

```vue
<!-- 错误：用 CSS 隐藏交互做只读，且半星开启但字段是整型 -->
<a-rate v-model:value="score" allow-half style="pointer-events: none" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Rate } from 'ant-design-vue'

const score = ref(0)
const tooltips = ['很差', '较差', '一般', '满意', '非常满意']
// 只读展示历史评分时用 disabled
const readonly = ref(true)
</script>

<template>
  <a-rate v-model:value="score" allow-half :tooltips="tooltips" :disabled="readonly" />
  <span>{{ score }} 分</span>
</template>
```
