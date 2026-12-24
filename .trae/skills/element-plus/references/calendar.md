---
skill: element-plus
title: Calendar
category: 数据展示
names: [Calendar]
summary: 整月日历展示，v-model 绑当前日期，用 date-cell 插槽渲染每天的档期数据
---

# `Calendar`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

整屏展示一个月的日历网格，每个日期格子里可以放当天的数据（排班、价格、打卡情况）。它更偏「展示 + 轻选择」，选中某天后由页面自己决定如何响应。

## 何时使用 / 何时不用

- 用：排班表、价格日历、打卡记录的月度总览。
- 用：需要在每一天格子里显示自定义内容（`#date-cell`）。
- 用：数据看板的月度视图，允许点选某天联动右侧详情。
- 不用：需要复杂排班编辑（拖拽、跨天、多时段），自研或专业日历库成本更低。
- 不用：只需要选一个日期，用 `DatePicker`，交互与无障碍都更完整。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值              | 默认值或注意事项                                   |
| ------------------- | ----------------------- | -------------------------------------------------- |
| `v-model`           | 当前选中日期（`Date`）  | 点击日期格会更新它                                 |
| `first-day-of-week` | 一周从周几开始          | 默认 `1`（周一），国内习惯保持一致                 |
| `#date-cell`        | 自定义日期格 `{ data }` | `data.day` 为 `YYYY-MM-DD`，`data.type` 区分上下月 |
| `#header`           | 自定义头部 `{ date }`   | 可加「今天 / 月份切换」操作                        |
| `range`             | 指定展示的月份范围      | 需要锁定到某个月时使用，以安装版本为准             |

## 使用规范

1. `v-model` 必须绑 `Date` 对象，绑字符串会导致高亮与实际选中不一致。
2. `#date-cell` 内要判断 `data.type === 'current-month'`，否则上月/下月的补位格也会渲染业务数据。
3. 日期文案统一用 `data.day`（`YYYY-MM-DD`），不要用 `new Date()` 本地格式化，跨时区会错一天。
4. 每天要展示的数据建议先用 `Map<日期, 数据>` 预处理，禁止在插槽里用 `find` 遍历全量数组。
5. 日历横向占满容器，必须放在宽度足够的区域；小屏应改为列表视图。
6. 日历格内的点击要区分「选中日期」与「打开详情」，避免一次点击触发两个动作。

## 反例

```vue
<!-- 错误：没有过滤上下月补位格，且用 find 在插槽里全量遍历 -->
<el-calendar v-model="date">
  <template #date-cell="{ data }">
    <div>{{ plans.find((p) => p.date === data.day)?.title }}</div>
  </template>
</el-calendar>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const current = ref(new Date())
const plans = ref([
  { date: '2026-12-01', title: '早班' },
  { date: '2026-12-02', title: '晚班' },
])

// 预处理为 Map，避免插槽内遍历
const planMap = computed(() => new Map(plans.value.map((item) => [item.date, item.title])))
</script>

<template>
  <el-calendar v-model="current" :first-day-of-week="1">
    <template #date-cell="{ data }">
      <!-- 只渲染本月格子，避免补位格显示上月数据 -->
      <div class="cell" :class="{ muted: data.type !== 'current-month' }">
        <span>{{ data.day.split('-')[2] }}</span>
        <span v-if="data.type === 'current-month' && planMap.get(data.day)" class="plan">
          {{ planMap.get(data.day) }}
        </span>
      </div>
    </template>
  </el-calendar>
</template>
```
