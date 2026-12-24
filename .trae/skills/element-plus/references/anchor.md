---
skill: element-plus
title: Anchor
category: 导航
names: [Anchor, AnchorLink]
summary: 长文档侧边目录锚点导航，href 与目标 id 严格一致，滚动时自动高亮当前小节
---

# `Anchor` / `AnchorLink`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

为长文档、帮助中心、设置页右侧生成可点击的目录，点击平滑滚动到对应小节，并在滚动时自动高亮当前所在小节。视觉上是一条竖向或横向的链接列表，可带左侧指示条（marker）。

## 何时使用 / 何时不用

- 用：文档详情页、帮助中心，正文有 5 个以上可识别的小节标题。
- 用：设置页需要「基本信息 / 权限 / 日志」快速跳转。
- 用：需要横向目录时设 `direction="horizontal"`，配合顶部页头。
- 不用：页面级路由切换（不同 URL），应用 `Menu` 或 `Tabs`。
- 不用：只跳一次到页顶，用 `Backtop` 即可。

## 关键 API

| 属性 / 事件 / 插槽       | 说明与取值                    | 默认值或注意事项                         |
| ------------------------ | ----------------------------- | ---------------------------------------- |
| `container`              | 滚动容器选择器或元素          | 默认监听 window；滚动区在内部时必须传    |
| `offset`                 | 锚点偏移量（px）              | 默认 `0`，有固定页头时设为页头高度       |
| `bound`                  | 高亮判定的边界值（px）        | 默认 `15`，越大越早切换高亮              |
| `direction`              | `vertical` / `horizontal`     | 默认 `vertical`                          |
| `type`                   | `default` / `underline`       | 默认 `default`，`underline` 为下划线样式 |
| `@change`                | 高亮变化 `(newHref, oldHref)` | 用于同步外部目录状态                     |
| `AnchorLink` `href`      | 目标锚点，如 `#usage`         | 必须与目标元素 `id` 完全一致，含 `#`     |
| `AnchorLink` `#sub-link` | 二级嵌套链接插槽              | 层级过深会伤害可读性，建议最多两级       |

## 使用规范

1. 必须保证 `href="#xxx"` 与目标元素 `id="xxx"` 完全一致，大小写和短横线都不能差；否则点击无反应。
2. 滚动容器不是 window 时必须传 `container`，否则高亮永远不跟随。
3. 有固定页头时 `:offset` 要等于页头高度，否则滚到位后标题被遮住。
4. 目标元素必须是页面内静态存在的节点；异步渲染的正文要等数据加载完再渲染 `Anchor`。
5. 目录层级最多两级，超过两级改用 `Menu` + 折叠，避免侧栏过长。
6. 每个锚点目标区块应有可见标题（`h2`/`h3`），保证键盘与读屏用户能定位语义。

## 反例

```vue
<!-- 错误：href 与 id 不一致，且滚动容器是内部 div 却没传 container -->
<div class="scroll-area">
  <el-anchor :offset="60">
    <el-anchor-link href="#basic-info" title="基本信息" />
  </el-anchor>
  <section id="base-info">...</section>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const activeHref = ref('#basic')
const sections = [
  { href: '#basic', title: '基本信息' },
  { href: '#permission', title: '权限配置' },
  { href: '#log', title: '操作日志' },
]
</script>

<template>
  <div class="doc-layout">
    <!-- offset 与固定页头 60px 对齐 -->
    <el-anchor :offset="60" :bound="20" @change="activeHref = $event">
      <el-anchor-link
        v-for="item in sections"
        :key="item.href"
        :href="item.href"
        :title="item.title"
      />
    </el-anchor>

    <div class="doc-body">
      <section id="basic"><h2>基本信息</h2></section>
      <section id="permission"><h2>权限配置</h2></section>
      <section id="log"><h2>操作日志</h2></section>
    </div>
  </div>
</template>
```
