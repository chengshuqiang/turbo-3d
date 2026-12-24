---
skill: ant-design-vue
title: Affix
category: 通用 General
names: [Affix]
summary: 把工具栏或侧栏固定在视口指定位置，用 offset-top 对齐固定页头高度，避免吸顶后被遮挡。
---

# `Affix`

> 返回目录：[index.md](../index.md)

## 用途

让子元素在页面滚动到阈值后固定（吸顶或吸底），解决长页面中操作栏滚出视野的问题。视觉上元素从文档流切换为固定定位，需要占位避免内容跳动。

## 何时使用 / 何时不用

- 用：长表格、长文档的筛选栏与操作栏吸顶。
- 用：详情页右侧目录跟随滚动。
- 用：底部结算栏或分页条吸底。
- 不用：只在某个局部滚动容器内吸顶，直接用该容器的 `position: sticky`。
- 不用：需要折叠动画的页头，改用 `Layout.Header` 配合自定义 sticky。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                       | 默认值或注意事项                         |
| ------------------ | -------------------------------- | ---------------------------------------- |
| `offsetTop`        | 距视口顶部多少像素时固定         | 模板写 `:offset-top`，应等于固定页头高度 |
| `offsetBottom`     | 距视口底部多少像素时固定         | 与 `offsetTop` 一般只用一个              |
| `target`           | 监听滚动的容器，函数返回 DOM     | 默认 `window`，写错则吸顶失效            |
| `@change`          | 固定状态变化，回调参数 `affixed` | 需要联动样式时使用                       |

## 使用规范

1. 按需引入 `import { Affix } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `:offset-top` 必须与页头实际高度一致（含边框），否则吸顶元素被页头遮挡。
3. 父级链路不能有 `overflow: hidden` / `auto`，否则固定定位失效。
4. 元素固定后宽度不再等于父容器，需显式给宽度或外层包裹定宽。
5. 吸顶会脱离文档流造成跳动，用等高占位容器兜住后续内容。
6. 弹窗或局部滚动区域内不用 Affix，改 `position: sticky` 更可控。

## 反例

```vue
<!-- 错误：父级 overflow: hidden，offset-top 又写 0 -->
<div style="overflow: hidden">
  <a-affix :offset-top="0">
    <a-button type="primary">工具栏</a-button>
  </a-affix>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { Affix } from 'ant-design-vue'
</script>

<template>
  <!-- 64px 与全局固定页头高度保持一致 -->
  <a-affix :offset-top="64">
    <div class="toolbar">
      <a-button type="primary">新建</a-button>
      <a-button>导出</a-button>
    </div>
  </a-affix>
</template>

<style scoped>
.toolbar {
  width: 100%;
  padding: 8px 16px;
  background: #fff;
}
</style>
```
