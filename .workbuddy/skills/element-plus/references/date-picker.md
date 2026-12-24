---
skill: element-plus
title: DatePicker
category: 表单（Form）
names: [DatePicker, TimePicker]
summary: 日期与时间选择，value-format 固定输出字符串，范围用 daterange 与 is-range
---

# `DatePicker` / `TimePicker`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

`DatePicker` 提供日历面板选择日期或日期时间，支持单日、区间、月、年、周等形态；`TimePicker` 用时分秒面板选择时间，支持单个与区间（`is-range`）。两者都把用户点选结果以字符串形式交给 `v-model`，避免前后端时区换算问题。

## 何时使用 / 何时不用

- 用：筛选条件里的日期 / 时间范围（`type="daterange"`、`is-range`）。
- 用：表单里的生日、有效期、预约时间。
- 用：需要禁用部分日期（`disabled-date`）时，如不可选未来日期。
- 不用：只能选固定的时间点（如每天 08:00~20:00 每 30 分钟），用 `TimeSelect`。
- 不用：需要快捷选项组合较多时，可在 `DatePicker` 上加 `shortcuts`，不要自己拼按钮组。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                                                             | 默认值或注意事项                           |
| ----------------------- | ---------------------------------------------------------------------- | ------------------------------------------ |
| `v-model`               | 选中值                                                                 | 单值或数组（区间），形态由 `type` 决定     |
| `type`                  | `date` / `datetime` / `daterange` / `datetimerange` / `month` / `year` | 默认 `date`                                |
| `value-format`          | 输出格式，如 `YYYY-MM-DD`                                              | 不传则输出 `Date` 对象，提交前易受时区影响 |
| `format`                | 显示格式                                                               | 仅影响展示，不影响 `v-model` 值            |
| `disabled-date`         | 禁用日期的判定函数                                                     | 返回 `true` 表示禁用                       |
| `shortcuts`             | 快捷选项 `{ text, value }`                                             | `value` 类型要与绑定值一致                 |
| `@change`               | 值变化                                                                 | 区间选择会一次性返回数组，注意判空         |
| `TimePicker` `is-range` | 时间区间                                                               | 默认 `false`，区间时值为长度为 2 的数组    |

## 使用规范

1. 必须显式声明 `value-format`，禁止把 `Date` 对象直接提交给后端，跨时区会偏移一天。
2. `format` 只控制显示；需要展示与存储不同时（`YYYY年MM月DD日` 展示、`YYYY-MM-DD` 存储）要分别配置。
3. 区间场景清空后值为 `null`，取值前必须判空，禁止直接 `range[0]`。
4. `disabled-date` 必须显式处理「今天」与闰年边界，返回 `true` 才是禁用，逻辑取反是最常见 bug。
5. `shortcuts` 的 `value` 类型必须与 `type` 匹配（区间给数组、单日给字符串或日期对象），否则点击无效。
6. 时间与日期分开存储时，`datetime` 避免与单独的 `TimePicker` 重复录入，容易产生不一致。

## 反例

```vue
<!-- 错误：没有 value-format，提交的是 Date 对象；区间清空后直接取下标会报错 -->
<script setup lang="ts">
const range = ref<Date[] | null>(null)
async function submit() {
  await api.list({ start: range.value[0], end: range.value[1] })
}
</script>
<el-date-picker v-model="range" type="daterange" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const range = ref<[string, string] | null>(null)
const time = ref<string>('')
const shortcuts = [
  { text: '最近 7 天', value: () => lastDays(7) },
  { text: '最近 30 天', value: () => lastDays(30) },
]

function lastDays(days: number): [Date, Date] {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - days)
  return [start, end]
}

async function query() {
  if (!range.value) return // 区间可能被清空
  const [start, end] = range.value // 已是 YYYY-MM-DD 字符串
  await api.list({ start, end, time: time.value })
}
</script>

<template>
  <el-date-picker
    v-model="range"
    type="daterange"
    value-format="YYYY-MM-DD"
    start-placeholder="开始日期"
    end-placeholder="结束日期"
    :shortcuts="shortcuts"
    :disabled-date="(date: Date) => date.getTime() > Date.now()"
  />
  <el-time-picker v-model="time" value-format="HH:mm:ss" placeholder="选择时间" />
  <el-button type="primary" @click="query">查询</el-button>
</template>
```
