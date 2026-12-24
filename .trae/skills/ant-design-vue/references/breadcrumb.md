---
skill: ant-design-vue
title: Breadcrumb
category: 导航 Navigation
names: [Breadcrumb]
summary: 层级面包屑导航，用 items 配置路径，最后一级不传 href，分隔符可全局统一通过 separator 设置。
---

# `Breadcrumb`

> 返回目录：[index.md](../index.md)

## 用途

展示当前页面在站点层级中的位置，并提供逐级返回的入口，解决深层页面的「我在哪、怎么回去」问题。视觉上是横向的短链路径，末级为纯文本。

## 何时使用 / 何时不用

- 用：三级及以上的页面层级，如「首页 / 订单 / 详情」。
- 用：从列表进入详情后需要回退路径。
- 用：需要展示筛选或分类的当前路径。
- 不用：只有一层结构的页面，面包屑没有信息量。
- 不用：步骤流程进度，改用 `Steps`；页内分栏切换改用 `Tabs`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项                   |
| ------------------ | ----------------------------- | ---------------------------------- |
| `items`            | 数组，元素含 `title` / `href` | 推荐写法，替代旧 `Breadcrumb.Item` |
| `separator`        | 分隔符文本或组件              | 默认 `/`，全站应统一一次           |
| `itemRender`       | 自定义每项渲染函数            | 需要接 `router-link` 时使用        |
| `params`           | 传给 `itemRender` 的上下文    | 与自定义渲染配合                   |
| `#separator`       | 分隔符插槽                    | 需要图标分隔符时使用               |

## 使用规范

1. 按需引入 `import { Breadcrumb } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 最后一级必须是纯文本，不要给它 `href`，否则用户会点回当前页。
3. 使用 `vue-router` 时通过 `itemRender` 输出 `router-link`，不要用 `href` 触发整页刷新。
4. 层级数据应由路由 `meta` 或菜单配置生成，不要在模板里手写中文，避免改路由后遗漏。
5. 移动端可截断中间层级，只保留首页、父级与当前页，防止换行。
6. 面包屑放在页面标题上方，与 `PageHeader` 一起使用时可作为其默认内容的一部分。

## 反例

```vue
<!-- 错误：末级也带 href，且分隔符与全站不一致 -->
<a-breadcrumb separator=">">
  <a-breadcrumb-item href="/list">列表</a-breadcrumb-item>
  <a-breadcrumb-item href="/list/1">详情</a-breadcrumb-item>
</a-breadcrumb>
```

## 示例

```vue
<script setup lang="ts">
import { Breadcrumb } from 'ant-design-vue'

// 末级不传 href，避免点击回到当前页
const items = [
  { title: '首页', href: '/' },
  { title: '订单列表', href: '/orders' },
  { title: '订单详情' },
]
</script>

<template>
  <a-breadcrumb :items="items" separator="/" />
</template>
```
