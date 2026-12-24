---
skill: ant-design-vue
title: TimePicker
category: 数据录入 Data Entry
names: [TimePicker]
summary: 时间选择用 v-model:value 并显式配置 value-format，展示格式用 format，范围选择值是数组。
---

# `TimePicker`

> 返回目录：[index.md](../index.md)

## 用途

让用户选择时分秒，解决时间字段手工输入格式错误的问题。视觉上是带时钟图标的下拉框，展开后为时分列表面板。

## 何时使用 / 何时不用

- 用：营业时间、预约时间、任务执行时刻。
- 用：需要限制可选时段（如只能 9:00~18:00）。
- 不用：需要同时选日期，改用 `DatePicker` 配 `show-time`。
- 不用：表达时长（如 90 分钟），改用 `InputNumber` 加单位。

## 关键 API

| 属性 / 事件 / 插槽        | 说明与取值                 | 默认值或注意事项           |
| ------------------------- | -------------------------- | -------------------------- |
| `value`                   | 时间值，配 `v-model:value` | 需按格式的字符串或日期对象 |
| `valueFormat`             | 输出格式，如 `HH:mm:ss`    | 设置后值为字符串           |
| `format`                  | 展示格式，如 `HH:mm`       | 与 `valueFormat` 可不同    |
| `hourStep` / `minuteStep` | 步长                       | 15 分钟粒度时设置          |
| `disabledTime`            | 函数，禁用部分时间         | 返回被禁用的时分秒配置     |
| `@change`                 | 值变化                     | 清空时参数为 `null`        |

## 使用规范

1. 按需引入 `import { TimePicker } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 必须显式配置 `value-format`，否则值是日期对象，提交格式不可控。
3. `format` 与 `value-format` 的精度要一致，展示到分钟却输出秒会误导用户。
4. 范围选择要校验起止顺序，用户可能选出倒序区间。
5. 跨天业务（22:00 到次日 02:00）需额外带日期字段，不能只用时间段表达。
6. 时区统一转成时间戳或 ISO 提交，只传 `HH:mm` 会丢失时区信息。

## 反例

```vue
<!-- 错误：没配 value-format，提交时值是日期对象；范围也不校验顺序 -->
<a-time-picker v-model:value="start" />
<a-time-range-picker v-model:value="range" />
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { TimePicker } from 'ant-design-vue'

// 只允许 15 分钟粒度，输出统一为 HH:mm
const form = reactive({ start: '', end: '' })
</script>

<template>
  <a-space>
    <a-time-picker
      v-model:value="form.start"
      value-format="HH:mm"
      format="HH:mm"
      :minute-step="15"
      placeholder="开始时间"
    />
    <a-time-picker
      v-model:value="form.end"
      value-format="HH:mm"
      format="HH:mm"
      :minute-step="15"
      placeholder="结束时间"
    />
  </a-space>
</template>
```
