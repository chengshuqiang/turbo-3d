---
skill: ant-design-vue
title: Layout
category: 布局 Layout
names: [Layout, Header/Sider/Content/Footer]
summary: 后台骨架用 Header 与 Sider 组合，Sider 显式给宽度与 collapsible，内容区独立滚动并持久化折叠态。
---

# `Layout` / `Header` / `Sider` / `Content` / `Footer`

> 返回目录：[index.md](../index.md)

## 用途

搭建典型的左导航右内容的管理后台骨架，解决页头、侧栏、内容区、页脚的定位与滚动问题。视觉上是顶部横条加左侧竖向菜单的两栏结构。

## 何时使用 / 何时不用

- 用：中后台系统的整体框架。
- 用：需要可折叠侧边导航的布局。
- 不用：单页营销站点，改用 `Flex` 或自定义栅格。
- 不用：只要顶部导航，用 `Layout` + `Header` 即可。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值                       | 默认值或注意事项     |
| ---------------------- | -------------------------------- | -------------------- |
| `Sider.width`          | 展开宽度                         | 常用 200~240         |
| `Sider.collapsed`      | 是否折叠，配 `v-model:collapsed` | 受控绑定             |
| `Sider.collapsible`    | 布尔，显示折叠触发器             | 自行控制时设 `false` |
| `Sider.breakpoint`     | 响应式断点，如 `lg`              | 移动端自动折叠       |
| `Sider.collapsedWidth` | 折叠后宽度                       | 设 `0` 会完全隐藏    |
| `Sider.theme`          | `dark` / `light`                 | 需与 Menu 主题一致   |

## 使用规范

1. 按需引入 `import { Layout } from 'ant-design-vue'` 后使用 `Layout.Sider`，或全量注册，二选一。
2. `Sider` 与内部 `Menu` 的主题必须一致，否则暗色侧栏出现浅色菜单接缝。
3. 折叠状态用 `v-model:collapsed` 受控并持久化，刷新后保持一致。
4. 内容区用 `overflow: auto` 加明确高度（如 `calc(100vh - 64px)`），不要让整页滚动。

## 反例

```vue
<!-- 错误：Sider 用 dark、Menu 用浅色，且内容区没有独立滚动 -->
<a-layout>
  <a-layout-sider theme="dark" :width="220"><a-menu mode="inline" /></a-layout-sider>
  <a-layout-content><router-view /></a-layout-content>
</a-layout>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Layout } from 'ant-design-vue'

// 折叠状态持久化，刷新后保持一致
const collapsed = ref(localStorage.getItem('collapsed') === '1')
const toggle = () => {
  collapsed.value = !collapsed.value
  localStorage.setItem('collapsed', collapsed.value ? '1' : '0')
}
</script>

<template>
  <a-layout style="height: 100vh">
    <a-layout-sider
      v-model:collapsed="collapsed"
      :width="220"
      theme="dark"
      collapsible
      breakpoint="lg"
    >
      <a-menu mode="inline" theme="dark" />
    </a-layout-sider>
    <a-layout>
      <a-layout-header style="height: 64px">页头</a-layout-header>
      <a-layout-content style="overflow: auto; padding: 16px"><router-view /></a-layout-content>
    </a-layout>
  </a-layout>
</template>
```
