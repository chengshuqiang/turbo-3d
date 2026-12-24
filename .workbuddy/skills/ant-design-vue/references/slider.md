---
skill: ant-design-vue
title: Slider
category: 数据录入 Data Entry
names: [Slider]
summary: 滑动选择数值或区间，v-model:value 单值为数字、range 模式为数组，请求要放在 after-change 里。
---

# `Slider`

> 返回目录：[index.md](../index.md)

## 用途

通过拖动在连续区间内取值，解决不需要精确输入时的数值选择问题。视觉上是带滑块与刻度提示的轨道。

## 何时使用 / 何时不用

- 用：价格区间、音量、透明度等连续值。
- 用：需要快速试错的阈值调整。
- 不用：需要精确输入具体数值，改用 `InputNumber`。
- 不用：取值是离散枚举，改用 `Radio` 或 `Segmented`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                 | 默认值或注意事项             |
| ------------------ | -------------------------- | ---------------------------- |
| `value`            | 当前值，配 `v-model:value` | `range` 时为数组             |
| `min` / `max`      | 取值区间                   | 建议显式设置                 |
| `step`             | 步长                       | 需能整除区间，否则末值取不到 |
| `range`            | 布尔，双滑块区间           | 值为 `[start, end]`          |
| `marks`            | 刻度标记对象               | 键为数值，值为文案           |
| `@afterChange`     | 拖动结束                   | 请求与落库放这里             |

## 使用规范

1. 按需引入 `import { Slider } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 显式设置 `min` / `max` / `step`，默认值可能随版本变化。
3. `range` 模式要做起止校验，用户可拖成交叉顺序，提交前需修正。
4. 请求与落库放在 `@afterChange`，`@change` 拖拽中会连续触发。
5. 刻度 `marks` 控制在 5 个以内，过多会与滑块重叠。
6. 表单内配合 `rules` 校验区间有效性，如最小值不能大于最大值。

## 反例

```vue
<!-- 错误：在 @change 里直接请求接口，拖动一次发出几十个请求 -->
<a-slider v-model:value="price" range @change="fetchList" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Slider } from 'ant-design-vue'

// range 模式值为数组，注意起止顺序
const price = ref<number[]>([0, 500])
const marks = { 0: '0', 250: '250', 500: '500' }

const onAfterChange = () => {
  const [min, max] = price.value
  if (min > max) price.value = [max, min]
}
</script>

<template>
  <a-slider
    v-model:value="price"
    range
    :min="0"
    :max="500"
    :step="10"
    :marks="marks"
    @afterChange="onAfterChange"
  />
</template>
```
