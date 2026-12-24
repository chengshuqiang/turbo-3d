---
skill: ant-design-vue
title: Statistic
category: 数据展示 Data Display
names: [Statistic]
summary: 指标数值展示用 value 配 precision，前后缀用 prefix 与 suffix，空值不要渲染成 0 误导用户。
---

# `Statistic`

> 返回目录：[index.md](../index.md)

## 用途

突出展示单个数值指标（销售额、增长量、倒计时），解决数字排版不统一、单位与精度混乱的问题。视觉上是小标题加醒目的大号数字。

## 何时使用 / 何时不用

- 用：仪表盘的核心指标卡。
- 用：需要千分位与统一精度的数据展示。
- 用：活动倒计时，用 `Statistic.Countdown`。
- 不用：需要趋势对比，改用图表。
- 不用：表格内的普通数值列，格式化文本即可。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值           | 默认值或注意事项          |
| ------------------- | -------------------- | ------------------------- |
| `value`             | 数值或可解析的字符串 | 大数注意精度              |
| `precision`         | 小数位数             | 金额固定 `2`              |
| `title`             | 指标名称             | 也可用 `#title` 插槽      |
| `prefix` / `suffix` | 前后缀               | 单位与货币符号用 `suffix` |
| `groupSeparator`    | 千分位分隔符         | 默认逗号                  |
| `#formatter`        | 自定义格式化函数     | 需要单位换算时使用        |

## 使用规范

1. 按需引入 `import { Statistic } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 同页指标卡统一 `precision` 与单位，避免有的带小数有的不带。
3. 数值为 `null` 或未返回时显示占位符，不要渲染成 `0`。
4. 跨币种不要只换后缀，单位与精度都要按币种区分。
5. 涨跌同时用文字标注方向，不能只靠颜色区分。
6. 倒计时基于服务端时间校准，避免客户端时间不准造成偏差。

## 反例

```vue
<!-- 错误：接口未返回时显示 0，且涨跌只靠颜色区分 -->
<a-statistic title="销售额" :value="data.amount ?? 0" suffix="元" />
<span style="color: red">12%</span>
```

## 示例

```vue
<script setup lang="ts">
import { Statistic } from 'ant-design-vue'

const data = { amount: 12345.6, rate: 12.5 }
</script>

<template>
  <a-row :gutter="16">
    <a-col :span="12">
      <a-statistic title="本月销售额" :value="data.amount" :precision="2" suffix="元" />
    </a-col>
    <a-col :span="12">
      <!-- 涨跌同时给文字方向，不只靠颜色 -->
      <a-statistic :value="data.rate" :precision="1" suffix="%">
        <template #title>环比增长（上升）</template>
      </a-statistic>
    </a-col>
  </a-row>
</template>
```
