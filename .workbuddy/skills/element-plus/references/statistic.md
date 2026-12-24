---
skill: element-plus
title: Statistic
category: 数据展示
names: [Statistic]
summary: 数据指标展示，value 必须是数字才能享受千分位与精度格式化
---

# `Statistic`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把单个关键指标以「标题 + 大号数字 + 前后缀」的形式展示，如「本月销售额 ¥1,234,567.00」「完成率 92%」。它负责数字的格式化（千分位、小数位），让仪表盘上的数值整齐可读。

## 何时使用 / 何时不用

- 用：仪表盘 / 概览页的核心指标卡。
- 用：需要千分位与固定小数位展示的金额、数量。
- 用：数值需要带单位前缀（¥、$）或后缀（%、人、单）。
- 不用：需要趋势对比与图表，用自研图表或图表库。
- 不用：需要可编辑的数值，用 `InputNumber`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值          | 默认值或注意事项                        |
| --------------------- | ------------------- | --------------------------------------- |
| `value`               | 指标数值            | 必须是 `number`，传字符串不会格式化     |
| `precision`           | 小数位数            | 默认 `0`，金额显式设 `2`                |
| `group-separator`     | 千分位分隔符        | 默认 `,`                                |
| `decimal-separator`   | 小数点符号          | 默认 `.`                                |
| `prefix` / `suffix`   | 数值前缀 / 后缀文案 | 也可用 `#prefix` / `#suffix` 插槽放图标 |
| `title`               | 指标名称            | 也可用 `#title` 插槽                    |
| `#prefix` / `#suffix` | 自定义前后缀节点    | 放货币符号、单位、趋势图标              |
| `value-style`         | 数值区样式对象      | 调整字号与颜色，不要覆盖内部类          |

## 使用规范

1. `value` 必须是数字类型，接口返回字符串时先 `Number()` 转换，否则千分位与精度都失效。
2. 金额统一 `:precision="2"` 并用 `group-separator=","`，全站保持一致，不要各卡片规则不同。
3. 空值 / `NaN` 要提前兜底为 `0` 或 `-`，直接渲染 `NaN` 会让指标卡看起来像故障。
4. 百分比场景建议把 `%` 放 `#suffix`，数值本身传 0~100 的数字，不要传 0~1。
5. 指标必须有口径说明（`#title` 或旁注 Tooltip），只给数字用户无法判断含义。
6. 大数字不要让字号随长度自适应缩放，固定字号 + 单位在标题里说明更易读。

## 反例

```vue
<!-- 错误：value 传的是字符串，千分位与精度全部失效；接口无值时直接渲染 NaN -->
<el-statistic title="本月销售额" :value="amount" :precision="2" />
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ rawAmount?: string | number; rate?: number }>()

// 字符串转数字并兜底，避免 NaN
const amount = computed(() => Number(props.rawAmount ?? 0) || 0)
// 百分比传 0~100 的数值
const rate = computed(() => Math.min(100, Math.max(0, Number(props.rate ?? 0))))
</script>

<template>
  <el-statistic title="本月销售额" :value="amount" :precision="2" group-separator=",">
    <template #prefix><span>¥</span></template>
  </el-statistic>

  <el-statistic title="任务完成率" :value="rate" :precision="1">
    <template #suffix><span>%</span></template>
  </el-statistic>
</template>
```
