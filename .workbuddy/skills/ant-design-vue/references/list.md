---
skill: ant-design-vue
title: List
category: 数据展示 Data Display
names: [List]
summary: 简单列表展示，dataSource 配 renderItem 或插槽，分页用内置 pagination，多列对比场景改用 Table。
---

# `List`

> 返回目录：[index.md](../index.md)

## 用途

以纵向条目展示同构数据（消息、任务、成员），解决「一条条读」而非「多列对比」的展示问题。视觉上是分隔线分隔的条目，可带头像与操作区。

## 何时使用 / 何时不用

- 用：消息流、操作日志、成员列表。
- 用：每条包含标题、描述与操作的富内容。
- 不用：需要多列排序筛选对比，改用 `Table`。
- 不用：卡片式网格，改用 `Row` / `Col` 配 `Card`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                | 默认值或注意事项            |
| --------------------- | ------------------------- | --------------------------- |
| `dataSource`          | 数据数组                  | 每项建议有唯一 `id`         |
| `renderItem`          | 渲染函数                  | 与 `#renderItem` 插槽二选一 |
| `itemLayout`          | `horizontal` / `vertical` | 有头像时用 `horizontal`     |
| `pagination`          | 布尔或分页配置            | 服务端分页需受控            |
| `#renderItem`         | 插槽式渲染                | 参数为当前项                |
| `#header` / `#footer` | 列表头尾                  | 放标题与操作                |

## 使用规范

1. 按需引入 `import { List } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `renderItem` 与 `#renderItem` 只能选一种，混用会渲染异常。
3. 服务端分页时 `pagination` 要受控，并在其 `onChange` 里回写页码重新请求。
4. 数据为空时直接渲染 `Empty`，不要指望列表自带空态。
5. 数据量超过百条要分页或虚拟滚动，DOM 过多会明显卡顿。
6. 列表项内不要再嵌套 `List`，层级超过两层改用 `Collapse` 分组。

## 反例

```vue
<!-- 错误：renderItem 与 #renderItem 同时使用，分页也未受控 -->
<a-list :data-source="rows" :render-item="renderItem" :pagination="{ pageSize: 10 }">
  <template #renderItem="{ item }">{{ item.name }}</template>
</a-list>
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { List } from 'ant-design-vue'

const state = reactive({ rows: [] as any[], total: 0, page: 1, pageSize: 10 })
const load = async () => {
  const res = await fetch(`/api/logs?page=${state.page}&size=${state.pageSize}`)
  const data = await res.json()
  state.rows = data.list
  state.total = data.total
}
// 翻页回写页码后重新请求
const onPageChange = (p: any) => ((state.page = p.current), load())
load()
</script>

<template>
  <a-list
    :data-source="state.rows"
    :pagination="{
      current: state.page,
      pageSize: state.pageSize,
      total: state.total,
      onChange: onPageChange,
    }"
  >
    <template #renderItem="{ item }"
      ><a-list-item>{{ item.title }}</a-list-item></template
    >
  </a-list>
</template>
```
