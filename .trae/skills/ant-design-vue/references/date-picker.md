---
skill: ant-design-vue
title: DatePicker
category: 数据录入 Data Entry
names: [DatePicker]
summary: 日期选择，v-model:value 配 valueFormat 明确输出字符串格式，范围选择用 RangePicker 且值是数组。
---

# `DatePicker`

> 返回目录：[index.md](../index.md)

## 用途

让用户从日历面板中选择日期或日期区间，解决时间字段的规范录入问题。视觉上是带日历图标的输入框，点击展开浮层面板。

## 何时使用 / 何时不用

- 用：表单中的单个日期、月份、年份字段。
- 用：报表的起止日期区间，使用 `RangePicker`。
- 用：需要限制可选范围（不可选未来日期）时配 `disabledDate`。
- 不用：只选时分秒且不涉及日期，改用 `TimePicker`。
- 不用：选项是几个固定日期，用 `Select` 更省操作。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                     | 默认值或注意事项               |
| ------------------ | ---------------------------------------------- | ------------------------------ |
| `value`            | 日期对象，配 `v-model:value`                   | 需 dayjs 对象，非字符串        |
| `valueFormat`      | 输出值的格式，如 `YYYY-MM-DD`                  | 设置后值为字符串，便于直接提交 |
| `format`           | 输入框展示格式                                 | 与 `valueFormat` 可不同        |
| `picker`           | `date` / `week` / `month` / `quarter` / `year` | 默认 `date`                    |
| `disabledDate`     | 函数，返回 `true` 禁用该日                     | 区间选择需处理边界             |
| `showTime`         | 布尔或对象，附加时间选择                       | 与 `valueFormat` 需含时分秒    |
| `@change`          | 值变化                                         | 清空时参数为 `null`            |

## 使用规范

1. 按需引入 `import { DatePicker } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 一定要配 `valueFormat`，否则值是 dayjs 对象，直接提交后端会序列化成 ISO 长串。
3. `RangePicker` 的值是数组，空值时长度与内容随版本不同，提交前统一判空。
4. 表单初始值要与 `valueFormat` 的类型一致，传 `''` 而不是 `null` 更稳妥。
5. `disabledDate` 中不要直接用 `new Date()` 比较跨时区边界，统一用 dayjs 且明确时区。
6. `showTime` 时 `valueFormat` 必须包含 `HH:mm:ss`，否则时间部分被丢弃。
7. 弹层在弹窗内被裁剪时配置 `getPopupContainer` 指向弹窗容器。

## 反例

```vue
<!-- 错误：没配 valueFormat，提交时值是 dayjs 对象 -->
<a-date-picker v-model:value="form.date" />
<!-- 请求体里出现 "2026-12-22T00:00:00.000Z" -->
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { DatePicker } from 'ant-design-vue'
import dayjs, { type Dayjs } from 'dayjs'

const form = reactive({ date: '' })
// 禁止选未来日期，值统一输出为字符串
const disabledDate = (d: Dayjs) => d && d > dayjs().endOf('day')
</script>

<template>
  <a-date-picker
    v-model:value="form.date"
    value-format="YYYY-MM-DD"
    format="YYYY-MM-DD"
    :disabled-date="disabledDate"
    placeholder="请选择日期"
  />
</template>
```
