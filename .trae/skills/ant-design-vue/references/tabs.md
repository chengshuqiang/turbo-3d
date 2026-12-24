---
skill: ant-design-vue
title: Tabs
category: 导航 Navigation
names: [Tabs]
summary: 页内多视图用 v-model:activeKey 受控配 items，切换不改路由，需要 URL 同步时自行写 query。
---

# `Tabs`

> 返回目录：[index.md](../index.md)

## 用途

在同一页面内切换多组平级内容，解决信息分区但不想跳转路由的问题。视觉上是横向标签栏加内容区，可带关闭按钮。

## 何时使用 / 何时不用

- 用：详情页的基础信息、日志、配置分区。
- 用：需要在同一上下文中对比多块内容。
- 用：可关闭的动态页签，用 `type="editable-card"`。
- 不用：切换会加载完全不同的页面，改用路由 + `Menu`。
- 不用：只有两个极简视图切换，改用 `Segmented`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                                | 默认值或注意事项           |
| --------------------- | ----------------------------------------- | -------------------------- |
| `activeKey`           | 当前页签，配 `v-model:activeKey`          | 必须与 `items` 的 key 一致 |
| `items`               | 页签配置，含 `key` / `label` / `children` | 推荐写法，替代 `TabPane`   |
| `type`                | `line` / `card` / `editable-card`         | 可关闭用 `editable-card`   |
| `tabPosition`         | `top` / `bottom` / `left` / `right`       | 纵向页签用 `left`          |
| `@change`             | 页签切换                                  | 参数为选中 key             |
| `@edit`               | `editable-card` 的增删回调                | 参数为 key 与动作          |
| `#tabBarExtraContent` | 标签栏右侧内容                            | 放全局操作按钮             |

## 使用规范

1. 按需引入 `import { Tabs } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `activeKey` 必须来自 `items` 的 key，禁用页签用 `disabled: true` 而不是移除。
3. 默认不懒加载，内容较重时给 `items` 加 `forceRender: false` 或用 `v-if` 控制。
4. 需要刷新后保持页签状态，把 `activeKey` 同步到路由 query。
5. `editable-card` 关闭页签要同步删除 `items` 数据，并处理关闭当前页签后的默认选中。
6. 页签标签控制在 6 个字以内，过多时用 `tabPosition="left"`。
7. 页签内容不要共享同一个表单实例，切换时会互相污染校验状态。

## 反例

```vue
<!-- 错误：activeKey 写死，点击页签后内容不变；关闭页签不删数据 -->
<a-tabs :active-key="'base'" type="editable-card">
  <a-tab-pane key="base" tab="基础" />
  <a-tab-pane key="log" tab="日志" />
</a-tabs>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Tabs } from 'ant-design-vue'

const active = ref('base')
const items = [
  { key: 'base', label: '基础信息', children: '基础内容' },
  { key: 'log', label: '操作日志', children: '日志内容' },
]
</script>

<template>
  <a-tabs v-model:activeKey="active" :items="items">
    <template #tabBarExtraContent><a-button size="small">刷新</a-button></template>
  </a-tabs>
</template>
```
