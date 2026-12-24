---
skill: element-plus
title: Slider
category: 表单（Form）
names: [Slider]
summary: 拖动滑块取值，必须显式配置 min/max/step，区间选择用 range 数组模型
---

# `Slider`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

通过拖动滑块在一个区间内取值，视觉上直观表达「当前值处于范围的什么位置」。支持单值、双滑块区间（`range`）、分段标记（`marks`）与竖直方向，常用于音量、缩放比例、价格区间等。

## 何时使用 / 何时不用

- 用：需要在范围内快速粗调（透明度、音量、缩放比例）。
- 用：价格 / 数量区间筛选（`range` + `show-input`）。
- 用：需要给用户「当前进度感」的取值，如配额使用量。
- 不用：需要精确数值输入（如金额 1234.56），用 `InputNumber`，滑块无法精确定位。
- 不用：只需在少量固定档位中选择，用 `Radio` 或 `Segmented`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值             | 默认值或注意事项                         |
| ------------------ | ---------------------- | ---------------------------------------- |
| `v-model`          | 数字；`range` 时为数组 | 区间必须有 2 个元素                      |
| `min` / `max`      | 取值范围               | 默认 `0` / `100`，业务必须显式设置       |
| `step`             | 步长                   | 默认 `1`，必须能整除区间，否则末端取不到 |
| `range`            | 双滑块区间             | 默认 `false`，值为 `[min, max]`          |
| `show-input`       | 右侧显示数字输入框     | 默认 `false`，大幅提升可调精度           |
| `show-stops`       | 显示间断点             | 默认 `false`，档位少时开启更直观         |
| `marks`            | 自定义刻度标记对象     | 键为数值，值为文案或样式对象             |
| `@change`          | 拖动结束触发 `(value)` | 连续拖动时 `@input` 会高频触发，慎用     |

## 使用规范

1. `min` / `max` / `step` 必须显式声明，默认 `0~100` 与实际业务范围不符会让人误判。
2. `step` 必须能整除 `(max - min)`，否则最大值取不到（如 0~100、step 30 只能到 90）。
3. 需要精确填写时开启 `show-input`，只靠拖动很难落到具体数值。
4. `@input` 在拖动过程中高频触发，禁止直接在其中发请求，请求统一放 `@change`。
5. 区间筛选提交前要判空并保证 `[小, 大]` 顺序，用户可能拖动成反向。
6. 竖直模式必须给容器固定高度，否则滑块高度为 0 无法拖动。

## 反例

```vue
<!-- 错误：step 30 无法整除 0~100，用户永远选不到 100 -->
<el-slider v-model="percent" :min="0" :max="100" :step="30" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const priceRange = ref<[number, number]>([200, 800])

const marks = {
  0: '0',
  500: '500',
  1000: { style: { color: '#F56C6C' }, label: '1000' },
}

function onRangeChange(value: number | number[]) {
  const [min, max] = value as [number, number]
  if (min > max) return // 防反向区间
  // 真实项目：fetchList({ min, max })
}
</script>

<template>
  <!-- 区间筛选：显式范围 + 可精确输入 -->
  <el-slider
    v-model="priceRange"
    range
    :min="0"
    :max="1000"
    :step="50"
    show-input
    show-stops
    :marks="marks"
    @change="onRangeChange"
  />
</template>
```
