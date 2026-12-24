---
skill: ant-design-vue
title: Anchor
category: 导航 Navigation
names: [Anchor]
summary: 长文档的页内锚点目录，items 的 href 必须与目标 id 一致，offset-top 对齐固定页头避免偏移。
---

# `Anchor`

> 返回目录：[index.md](../index.md)

## 用途

在长页面中生成可点击的页内目录，并随滚动高亮当前区块，解决用户定位困难的问题。视觉上是竖直的链接列表，当前项带主题色。

## 何时使用 / 何时不用

- 用：文档、帮助中心、长表单分节页面的页内导航。
- 用：详情页字段极多，需要快速跳到某个分组。
- 不用：跳转到其他路由页面，改用 `Menu` 或 `Breadcrumb`。
- 不用：内容只有两三屏，直接用 `Divider` 分节即可。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值                               | 默认值或注意事项        |
| -------------------- | ---------------------------------------- | ----------------------- |
| `items`              | 含 `key` / `href` / `title` / `children` | `href` 写成 `#目标id`   |
| `offsetTop`          | 高亮判定的顶部偏移                       | 有固定页头时必填        |
| `targetOffset`       | 滚动落点的顶部偏移                       | 与 `offsetTop` 通常同值 |
| `affix`              | 布尔，目录是否吸顶                       | 局部滚动容器内关闭      |
| `@click` / `@change` | 点击 / 激活项变化                        | 参数含 `href`           |

## 使用规范

1. 按需引入 `import { Anchor } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `href` 与目标元素 `id` 必须完全一致（含大小写），否则点击无反应。
3. 有固定页头时同时设置 `:offset-top` 与 `:target-offset`，否则高亮与落点错位。
4. 锚点内容必须在组件之后的 DOM 中渲染，异步数据要等渲染完成再生成 items。
5. 单页路由下锚点会改写 URL hash，需与 `scrollBehavior` 约定避免冲突。
6. 窄屏隐藏目录，避免与正文挤占宽度。

## 反例

```vue
<!-- 错误：href 与目标 id 不一致，且未设 offset-top -->
<a-anchor :items="[{ key: 'a', href: '#section-a', title: '概述' }]" />
<h2 id="sectionA">概述</h2>
```

## 示例

```vue
<script setup lang="ts">
import { Anchor } from 'ant-design-vue'

// href 必须与区块 id 严格对应
const items = [
  { key: 'base', href: '#base', title: '基础信息' },
  { key: 'spec', href: '#spec', title: '规格参数' },
]
</script>

<template>
  <div style="display: flex; gap: 24px">
    <a-anchor
      style="width: 200px; flex: none"
      :items="items"
      :offset-top="64"
      :target-offset="64"
    />
    <div>
      <section id="base"><h2>基础信息</h2></section>
      <section id="spec"><h2>规格参数</h2></section>
    </div>
  </div>
</template>
```
