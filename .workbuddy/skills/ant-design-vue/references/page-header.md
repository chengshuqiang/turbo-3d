---
skill: ant-design-vue
title: PageHeader
category: 导航 Navigation
names: [PageHeader]
summary: 详情页头部区块，用 title 与 sub-title 展示页名，返回按钮由 @back 自行实现路由跳转。
---

# `PageHeader`

> 返回目录：[index.md](../index.md)

## 用途

在详情页顶部集中展示页面标题、副标题、返回入口与操作区，解决页面头部信息散落的问题。视觉上是带左侧返回箭头与底部横线的标题区。

## 何时使用 / 何时不用

- 用：详情页顶部，需要返回上一级列表。
- 用：页面需要标题、面包屑与操作按钮组合展示。
- 用：需要在页头放统计信息或标签。
- 不用：列表页，列表通常用 `Card` 标题或工具栏即可。
- 不用：新项目建议改用自定义头部或 `PageContainer` 类方案，该组件已不推荐继续扩展。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值       | 默认值或注意事项                     |
| ------------------- | ---------------- | ------------------------------------ |
| `title`             | 页面标题         | 也可用 `#title` 插槽                 |
| `sub-title`         | 副标题           | 模板写 `sub-title`                   |
| `@back`             | 点击返回箭头触发 | 不会自动跳转，需自行 `router.back()` |
| `backIcon`          | 自定义返回图标   | 传 `false` 可隐藏                    |
| `ghost`             | 布尔，透明背景   | 与页头背景融合时使用                 |
| `#extra`            | 右侧操作区       | 放主要按钮                           |
| `#tags` / `#footer` | 标签与底部内容   | 用于状态标签与统计                   |

## 使用规范

1. 按需引入 `import { PageHeader } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `@back` 不会自动导航，要在回调里明确 `router.back()` 或 `router.push('/list')`。
3. 该组件在较新版本已标记废弃，是否可长期使用以安装版本为准，新项目优先自定义实现。
4. 直接刷新进入详情页时，`router.back()` 可能退出站点，需判断历史栈再决定跳转目标。
5. 标题过长用省略号并加 `Tooltip`，保证操作区不被挤压。
6. 页头高度要与 `Affix` 的 `offset-top` 保持一致，否则吸顶元素被遮挡。
7. 移动端隐藏副标题，避免头部过高挤占内容。

## 反例

```vue
<!-- 错误：只监听 @back 不写跳转，点击返回无任何反应 -->
<a-page-header title="订单详情" @back="() => {}" />
```

## 示例

```vue
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { PageHeader } from 'ant-design-vue'

const router = useRouter()
// 返回需自行实现，并兼容直接刷新的场景
const onBack = () => {
  if (window.history.length > 1) router.back()
  else router.push('/orders')
}
</script>

<template>
  <a-page-header title="订单详情" sub-title="A1001" ghost @back="onBack">
    <template #extra>
      <a-button type="primary">编辑</a-button>
    </template>
    <template #tags><a-tag color="blue">已支付</a-tag></template>
  </a-page-header>
</template>
```
