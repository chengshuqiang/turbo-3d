---
skill: element-plus
title: Breadcrumb
category: 导航
names: [Breadcrumb, BreadcrumbItem]
summary: 层级路径导航，统一 :separator 分隔符，末级为纯文本并承接路由跳转
---

# `Breadcrumb` / `BreadcrumbItem`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

在页面顶部展示「首页 / 订单管理 / 订单详情」这样的层级路径，让用户知道自己在系统中的位置，并能一步回到任意上层。视觉上是一行用分隔符连接的文字链接，通常紧跟页头标题。

## 何时使用 / 何时不用

- 用：三级及以上层级的列表页、详情页，用户需要回溯上级。
- 用：内容页与首页之间没有明显返回按钮时，提供路径感。
- 用：`BreadcrumbItem` 的 `to` 直接给路由对象，交给 vue-router 处理跳转。
- 不用：只有一层页面，面包屑只会显示一个冗余条目。
- 不用：需要明确的「返回上一页」动作，改用 `PageHeader` 的返回箭头。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值                       | 默认值或注意事项                          |
| -------------------------- | -------------------------------- | ----------------------------------------- |
| `separator`                | 分隔符文本                       | 默认 `/`；全站必须统一，不要逐项覆盖      |
| `separator-icon`           | 分隔符图标组件                   | 与 `separator` 二选一，图标需可访问性兜底 |
| `BreadcrumbItem` `to`      | 路由跳转目标（RouteLocationRaw） | 需要 vue-router；末级当前页禁止传         |
| `BreadcrumbItem` `replace` | 跳转是否替换历史记录             | 默认 `false`，筛选类跳转建议 `true`       |
| `#default`（Item）         | 显示文本                         | 未传时用 `to` 无法推导文案，必须写        |
| `#separator`（Item）       | 单项自定义分隔符                 | 只用于特殊分隔，不要破坏全局一致性        |

## 使用规范

1. 必须用 `:separator` 统一分隔符，禁止手写 `>`、`»` 文本节点当作分隔符。
2. 当前页（最后一级）必须是不带 `to` 的纯文本，禁止给它加跳转，避免用户重复刷新。
3. 中间层级的文案要与目标页标题一致，否则用户点进去会有「走错页面」的错觉。
4. 层级超过 5 级时中间折叠为省略项，不要无限铺满挤压标题。
5. 面包屑是导航区域，必须放在 `<nav aria-label="面包屑">` 或页头语义区内。
6. 面包屑由路由数据推导时，禁止在组件内硬编码，避免详情页 ID 与文案不一致。

## 反例

```vue
<!-- 错误：手写分隔符；当前页也加了 to，点击会重复跳转 -->
<el-breadcrumb>
  <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
  <span>&gt;</span>
  <el-breadcrumb-item :to="{ path: '/orders/1' }">订单详情</el-breadcrumb-item>
</el-breadcrumb>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
// 由路由 meta 推导层级，避免硬编码
const crumbs = computed(() => [
  { title: '首页', path: '/' },
  { title: '订单管理', path: '/orders' },
  { title: `订单 ${route.params.id}`, path: '' },
])
</script>

<template>
  <nav aria-label="面包屑">
    <el-breadcrumb separator="/">
      <el-breadcrumb-item v-for="(item, index) in crumbs" :key="item.title">
        <!-- 末级为当前页，保持纯文本 -->
        <template v-if="index === crumbs.length - 1">{{ item.title }}</template>
        <router-link v-else :to="item.path">{{ item.title }}</router-link>
      </el-breadcrumb-item>
    </el-breadcrumb>
  </nav>
</template>
```
