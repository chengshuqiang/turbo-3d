---
skill: ant-design-vue
title: Grid
category: 布局 Layout
names: [Grid, Row/Col]
summary: 24 栅格布局，Row 用 gutter 控制列间距，Col 用 span 与 xs/md 断点实现响应式列数。
---

# `Grid` / `Row` / `Col`

> 返回目录：[index.md](../index.md)

## 用途

用 24 等分的栅格系统排布页面区块，解决多列布局在不同屏幕下的对齐与换行问题。视觉上是固定列宽比例的横向网格，可设置列间距。

## 何时使用 / 何时不用

- 用：表单双列、卡片矩阵、图文左右分栏。
- 用：需要在断点间切换列数（手机一列、桌面三列）。
- 用：需要精确控制列间距与偏移。
- 不用：一维简单排列，`Flex` 或 `Space` 更轻。
- 不用：需要瀑布流或不等高自适应，改用手写 CSS Grid。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                 | 默认值或注意事项               |
| ------------------ | -------------------------- | ------------------------------ |
| `Row.gutter`       | 列间距，数字或响应式对象   | 推荐 `[16, 16]` 同时设横纵间距 |
| `Row.justify`      | 主轴对齐方式               | 如 `space-between`             |
| `Row.align`        | 交叉轴对齐方式             | 如 `middle`                    |
| `Col.span`         | 占 24 栅格中的列数         | 默认 `24` 独占一行             |
| `Col.offset`       | 左侧偏移列数               | 用于居中或错位布局             |
| `Col.xs/md/xl`     | 断点下的 `span` 或配置对象 | 移动优先，逐级覆盖             |
| `Col.flex`         | 弹性宽度                   | 与 `span` 择一使用             |

## 使用规范

1. 按需引入 `import { Row, Col } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 一行内的 `Col` 的 `span` 加起来不要超过 24，否则自动换行且出现空隙。
3. `gutter` 只能写在 `Row` 上，不要给 `Col` 写 `margin`，会破坏等距。
4. 横向 `gutter` 会导致行宽溢出，父级需有 `overflow: hidden` 或按官方建议留出边距。
5. 响应式采用移动优先：先写 `xs`，再逐级写 `md` / `lg`，不要只写大断点。
6. 表单单列时不要用栅格包裹，直接 `layout="vertical"` 更简单。
7. 嵌套栅格时内层 `Row` 的 `gutter` 是独立体系，注意间距叠加。

## 反例

```vue
<!-- 错误：三个 span=12 超过 24，第三个被挤到下一行；gutter 写在 Col 上 -->
<a-row>
  <a-col :span="12" style="margin-right: 16px">A</a-col>
  <a-col :span="12">B</a-col>
  <a-col :span="12">C</a-col>
</a-row>
```

## 示例

```vue
<script setup lang="ts">
import { Row, Col } from 'ant-design-vue'
</script>

<template>
  <!-- 手机一列、平板两列、桌面三列 -->
  <a-row :gutter="[16, 16]">
    <a-col v-for="n in 3" :key="n" :xs="24" :md="12" :xl="8">
      <a-card :title="`指标 ${n}`">内容</a-card>
    </a-col>
  </a-row>
</template>
```
