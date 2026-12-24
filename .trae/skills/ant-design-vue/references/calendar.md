---
skill: ant-design-vue
title: Calendar
category: 数据展示 Data Display
names: [Calendar]
summary: 月历与年历视图，v-model:value 控制当前面板，用日期格插槽渲染档期、排班等内容。
---

# `Calendar`

> 返回目录：[index.md](../index.md)

## 用途

以整月网格展示日期，并在每个日期格里承载业务内容（排班、档期、日程数量），解决按天维度浏览与定位的问题。视觉上是完整月份表格，头部含年月切换。

## 何时使用 / 何时不用

- 用：排班、值班表、活动档期等需要整月浏览的场景。
- 用：只读日历，重点是日期格里的自定义内容。
- 用：需要年视图快速定位月份，用 `mode="year"`。
- 不用：用户从一批日期中挑选一个或一段，改用 `DatePicker`（占用空间小）。
- 不用：数据密集的日程管理（拖拽、跨天事件），改用专业日历组件。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值                         | 默认值或注意事项         |
| -------------------------- | ---------------------------------- | ------------------------ |
| `value`                    | 当前面板日期，配合 `v-model:value` | 需传日期对象，不是字符串 |
| `mode`                     | `month` / `year`                   | 默认 `month`             |
| `fullscreen`               | 布尔，是否整屏模式                 | 卡片内嵌时设 `false`     |
| `#dateCellRender`          | 自定义日期格内容                   | 参数为当前日期对象       |
| `#monthCellRender`         | 年视图下的月份格内容               | 仅 `mode="year"` 生效    |
| `disabledDate`             | 函数，返回 `true` 表示禁用         | 用于限制可选区间         |
| `@select` / `@panelChange` | 选中日期 / 面板切换                | 翻月不会触发 `@select`   |

## 使用规范

1. 按需引入 `import { Calendar } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `v-model:value` 绑定的必须是日期对象（dayjs 等），与接口字符串需在边界转换。
3. 日期格内容量要控制，超过两三行会被裁切，多数据时改用数量角标。
4. 面板切换（`@panelChange`）与选择日期（`@select`）语义不同，翻月加载数据要监听前者。
5. 内嵌到卡片或抽屉时设置 `:fullscreen="false"`，否则高度会撑满容器。
6. 需要与表单联动时放进 `a-form-item` 并给 `name`，注意其值类型与后端格式的映射。
7. 日期格内不要放可点击的复杂交互，键盘与焦点管理会失控。

## 反例

```vue
<!-- 错误：值传字符串，且只在 @select 里请求数据，翻月后不刷新 -->
<a-calendar v-model:value="'2026-12-01'" @select="loadMonth" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Calendar } from 'ant-design-vue'

// 面板值必须是日期对象
const value = ref(new Date())
const load = (d: Date) => {
  // 翻月与选中都会走这里，按年月拉取
  console.log(d.getFullYear(), d.getMonth() + 1)
}
</script>

<template>
  <a-calendar v-model:value="value" :fullscreen="false" @panelChange="load">
    <template #dateCellRender="{ current }">
      <span v-if="current.getDate() === 15" class="dot">有排班</span>
    </template>
  </a-calendar>
</template>
```
