---
skill: ant-design-vue
title: InputNumber
category: 数据录入 Data Entry
names: [InputNumber]
summary: 数字输入用 v-model:value 配 min/max/precision，金额固定两位精度，超出范围需自行夹取后再提交。
---

# `InputNumber`

> 返回目录：[index.md](../index.md)

## 用途

限制用户只能输入数字，并提供步进按钮与精度控制，解决金额、数量等数值字段的非法输入问题。视觉上是带上下箭头的输入框。

## 何时使用 / 何时不用

- 用：金额、数量、比例、库存等数值输入。
- 用：需要限定上下限与精度的场景。
- 用：需要千分位格式化展示，配 `formatter`。
- 不用：编号、手机号等本质是字符串，改用 `Input`。
- 不用：从固定区间取值且偏好拖动，改用 `Slider`。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值               | 默认值或注意事项              |
| ---------------------- | ------------------------ | ----------------------------- |
| `value`                | 数值，配 `v-model:value` | 清空时为 `null`，不是空字符串 |
| `min` / `max`          | 允许的最小/最大值        | 超出范围会被自动修正          |
| `precision`            | 小数位数                 | 金额固定 `2`                  |
| `step`                 | 步进值                   | 默认 `1`                      |
| `formatter` / `parser` | 展示格式与解析函数       | 必须成对实现，否则回填出错    |
| `stringMode`           | 布尔，以字符串返回大数   | 超长精度时必须开启            |
| `@change`              | 值变化                   | 参数可能是 `null`             |

## 使用规范

1. 按需引入 `import { InputNumber } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 清空时值为 `null`，提交前需转换成后端接受的格式，不要直接把 `null` 塞进必填字段。
3. 金额字段固定 `:precision="2"`，并统一单位（元/分），避免前后端换算错位。
4. 使用 `formatter` 加了千分位，就必须写对应的 `parser`，否则再次聚焦时值解析失败。
5. 超过 `Number.MAX_SAFE_INTEGER` 的编号类数值开启 `stringMode`，防止精度丢失。
6. 在表单内配合 `rules` 的 `type: 'number'` 校验，不要只靠 `required`。
7. 宽度与对齐方式统一（金额右对齐），并在表格中使用 `small` 尺寸。

## 反例

```vue
<!-- 错误：只写了 formatter 没写 parser，二次编辑时值变成 NaN -->
<a-input-number v-model:value="amount" :formatter="(v) => `¥ ${v}`" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { InputNumber } from 'ant-design-vue'

const amount = ref<number | null>(null)
// formatter 与 parser 必须成对出现
const formatter = (v?: string | number) => `¥ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const parser = (v?: string) => (v ? v.replace(/[^\d.]/g, '') : '')
</script>

<template>
  <a-input-number
    v-model:value="amount"
    :min="0"
    :max="99999"
    :precision="2"
    :formatter="formatter"
    :parser="parser"
    placeholder="请输入金额"
  />
</template>
```
