---
skill: element-plus
title: TimeSelect
category: 表单（Form）
names: [TimeSelect]
summary: 只能从固定时间点中选择，用 start/end/step 生成候选，替代自由时间输入
---

# `TimeSelect`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

把时间选择收敛为一组固定时间点（如营业时间 08:00~20:00、每 30 分钟一个档位），用户只能从下拉列表里挑，不能随意输入任意时刻。适合预约时段、排班档期这类必须对齐业务档位的场景。

## 何时使用 / 何时不用

- 用：预约 / 挂号 / 排班的固定档期选择。
- 用：业务只允许整点或半点，需要杜绝 `08:17` 这样的时间。
- 用：需要限制在 `start`~`end` 之间且步长固定。
- 不用：需要任意时刻（精确到分或秒），用 `TimePicker`。
- 不用：需要选择日期 + 时间，用 `DatePicker` 的 `datetime`。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                  | 默认值或注意事项                            |
| ----------------------- | --------------------------- | ------------------------------------------- |
| `v-model`               | 选中时间字符串              | 值形如 `08:30`，格式与 `start` / `end` 一致 |
| `start`                 | 可选时间起点                | 默认 `09:00`，必须早于 `end`                |
| `end`                   | 可选时间终点                | 默认 `18:00`                                |
| `step`                  | 时间间隔                    | 默认 `00:30`，需能整除起止区间              |
| `min-time` / `max-time` | 额外限制的最早 / 最晚可选值 | 用于动态限制（如「现在之后」）              |
| `clearable`             | 清空按钮                    | 默认 `true`                                 |
| `placeholder`           | 占位文案                    | 建议写清档位规则                            |
| `@change`               | 选中值变化                  | 选中即触发，适合联动查询                    |

## 使用规范

1. `start` / `end` / `step` 必须显式声明，默认 `09:00~18:00` 可能与业务营业时间不符。
2. `step` 必须能整除 `end - start`，否则最后一档（如 20:00）不会出现。
3. 需要「只能选当前时间之后」时用 `min-time` 动态计算，不要只靠禁用日期。
4. 该组件只输出 `HH:mm` 字符串，不含日期与时区，跨天场景必须自行处理日期部分。
5. 用 `clearable` 时提交前要判空，空字符串不能直接传给后端的时间字段。
6. 档位很多（> 32）时下拉过长，应改为 `TimePicker` 配 `disabled-hours`，或拆分时段。

## 反例

```vue
<!-- 错误：step 30 分钟与 09:00~17:20 不整除，17:00 之后一档缺失且不易察觉 -->
<el-time-select v-model="time" start="09:00" end="17:20" step="00:30" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const time = ref('')
// 只允许选择当前时刻之后的档位
const minTime = computed(() => {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = now.getMinutes() < 30 ? '30' : '00'
  return `${now.getMinutes() < 30 ? hh : String(now.getHours() + 1).padStart(2, '0')}:${mm}`
})

function submit() {
  if (!time.value) return // 可能被清空
  // 真实项目：await api.book({ time: time.value })
}
</script>

<template>
  <!-- 固定档位：08:00~20:00，每 30 分钟一档 -->
  <el-time-select
    v-model="time"
    start="08:00"
    end="20:00"
    step="00:30"
    :min-time="minTime"
    placeholder="请选择预约时段（每 30 分钟）"
    clearable
    @change="submit"
  />
</template>
```
