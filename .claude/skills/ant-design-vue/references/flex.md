---
skill: ant-design-vue
title: Flex
category: 布局 Layout
names: [Flex]
summary: 一维弹性布局容器，直接声明 justify、align、gap、vertical，替代手写 flex 样式与嵌套 Space。
---

# `Flex`

> 返回目录：[index.md](../index.md)

## 用途

以声明式属性完成一行或一列的弹性布局，解决手写 `display: flex` 样式零散、间距不统一的问题。视觉上不产生额外装饰，只负责子元素的排列。

## 何时使用 / 何时不用

- 用：工具栏左右两端对齐（`justify="space-between"`）。
- 用：卡片内图标与文字的垂直居中。
- 用：需要统一 `gap` 的等距排列。
- 不用：只是给几个行内元素加间距，`Space` 更轻量。
- 不用：需要 24 栅格换行与断点控制，改用 `Row` / `Col`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                                    | 默认值或注意事项              |
| ------------------ | ------------------------------------------------------------- | ----------------------------- |
| `vertical`         | 布尔，改为纵向排列                                            | 等价 `flex-direction: column` |
| `justify`          | `start` / `center` / `end` / `space-between` / `space-around` | 主轴对齐                      |
| `align`            | `start` / `center` / `end` / `stretch` / `baseline`           | 交叉轴对齐                    |
| `gap`              | `small` / `middle` / `large` 或数字                           | 推荐用 `gap` 代替外边距       |
| `wrap`             | 布尔或 `wrap` / `nowrap`                                      | 窄屏溢出时开启                |
| `flex`             | 容器自身的 flex 简写                                          | 作为子项被撑满时使用          |
| `component`        | 渲染的标签名                                                  | 需要语义标签时指定            |

## 使用规范

1. 按需引入 `import { Flex } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 间距统一用 `gap`，不要给子元素写 `margin-right`，否则最后一项出现多余留白。
3. 需要子项撑满剩余空间时，在子元素上写 `flex: 1`，不要给容器加宽度计算。
4. 两者都需要换行时同时设置 `wrap` 与 `gap`，并给容器宽度的约束。
5. 纵向排列用 `vertical`，不要靠 `flex-direction` 内联样式混用。
6. 语义化场景给 `component` 指定 `header` / `nav` 等标签，避免全是 `div`。

## 反例

```vue
<!-- 错误：用 margin 制造间距，最后一项多出右侧留白 -->
<a-flex>
  <a-button style="margin-right: 8px">上一步</a-button>
  <a-button type="primary" style="margin-right: 8px">下一步</a-button>
</a-flex>
```

## 示例

```vue
<script setup lang="ts">
import { Flex } from 'ant-design-vue'
</script>

<template>
  <!-- justify 撑开两端，gap 统一间距 -->
  <a-flex justify="space-between" align="center" gap="middle">
    <span>共 128 条记录</span>
    <a-flex gap="small">
      <a-button>导出</a-button>
      <a-button type="primary">新建</a-button>
    </a-flex>
  </a-flex>
</template>
```
