---
skill: element-plus
title: InputNumber
category: 表单（Form）
names: [InputNumber]
summary: 数字输入框，统一 min/max/precision，金额固定两位小数并显式处理空值
---

# `InputNumber`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

提供带步进按钮的数字输入框，能约束取值范围、小数位数与步长，避免用户输入非法数字。适用于数量、金额、比例、排序权重等数值字段。

## 何时使用 / 何时不用

- 用：数量、库存、排序值等有明确上下限的整数输入。
- 用：金额、费率等需要固定小数位（`:precision="2"`）的数值。
- 用：希望用户能点「+ / -」微调的场景。
- 不用：订单号、身份证、手机号等「长得像数字的标识」，用 `Input`，避免精度丢失。
- 不用：需要在 0~100 之间拖动取值，用 `Slider` 更直观。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                        | 默认值或注意事项                         |
| ------------------- | --------------------------------- | ---------------------------------------- |
| `v-model`           | 数值，可为 `null`                 | 清空后是 `null`，不是 `0`，取值必须判空  |
| `min` / `max`       | 允许的最小 / 最大值               | 默认无限制，业务必须显式设置             |
| `precision`         | 保留小数位数                      | 金额固定 `2`，不传会保留输入原样         |
| `step`              | 步进值                            | 默认 `1`，金额可设 `0.01`                |
| `step-strictly`     | 只能输入步长的整数倍              | 默认 `false`，开启后手动输入会被就近取整 |
| `controls-position` | `right` 让按钮竖排在右侧          | 默认两侧，窄容器建议 `right`             |
| `@change`           | 值变化 `(currentValue, oldValue)` | 失焦或点击按钮后触发                     |
| `value-on-clear`    | 清空后回落的值                    | 默认 `null`，需要回到 `0` 时显式设置     |

## 使用规范

1. 业务数值必须显式设 `min` / `max`，不设会让用户输入极端值，后端与图表都会崩。
2. 金额必须 `:precision="2"` 且配合 `:step="0.01"`，避免出现 `19.999` 这类脏数据。
3. `v-model` 可能为 `null`，参与计算前必须 `?? 0` 或做空值校验，直接相加会得到 `NaN`。
4. 表单校验用 `type: 'number'` 并设 `min`，`required` 对 `0` 的判定容易误判，需自定义 `validator`。
5. 禁止用它承载订单号、卡号等长数字标识，JS 数字精度会截断末位，改用 `Input` + 字符串。
6. 窄容器（表格单元格内）设 `controls-position="right"`，否则左右按钮会挤压输入区。

## 反例

```vue
<!-- 错误：金额没有 precision，且 null 直接参与计算得到 NaN -->
<el-input-number v-model="price" :min="0" />
<el-input-number v-model="total" :min="0" />
<span>{{ price * count }}</span>
```

## 示例

```vue
<script setup lang="ts">
import { computed, reactive } from 'vue'
import type { FormRules } from 'element-plus'

const form = reactive<{ price: number | null; count: number | null }>({ price: null, count: 1 })

// 空值统一兜底，避免 NaN
const total = computed(() => (form.price ?? 0) * (form.count ?? 0))

const rules: FormRules = {
  price: [
    {
      required: true,
      validator: (_rule, value, callback) => {
        if (value === null || value === undefined) return callback(new Error('请输入单价'))
        if (value <= 0) return callback(new Error('单价必须大于 0'))
        callback()
      },
      trigger: 'change',
    },
  ],
}
</script>

<template>
  <el-form :model="form" :rules="rules" label-width="88px">
    <el-form-item label="单价" prop="price">
      <el-input-number
        v-model="form.price"
        :min="0.01"
        :max="999999"
        :precision="2"
        :step="0.01"
        controls-position="right"
      />
    </el-form-item>
    <el-form-item label="数量" prop="count">
      <el-input-number v-model="form.count" :min="1" :max="999" :precision="0" />
    </el-form-item>
  </el-form>
  <p>合计：{{ total.toFixed(2) }}</p>
</template>
```
