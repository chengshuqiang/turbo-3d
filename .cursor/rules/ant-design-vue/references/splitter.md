---
skill: ant-design-vue
title: Splitter
category: 布局 Layout
names: [Splitter]
summary: 可拖拽分栏布局，用 Splitter.Panel 定义面板并设置 min 最小尺寸，防止拖到 0 后无法恢复。
---

# `Splitter`

> 返回目录：[index.md](../index.md)

## 用途

把区域切成可拖拽调整大小的多栏（列表加详情、上下日志），解决固定宽度无法适配内容的问题。视觉上是带拖拽条的分栏容器。

## 何时使用 / 何时不用

- 用：左侧列表加右侧详情的双栏布局。
- 用：需要在同屏对比两块内容。
- 不用：布局固定不需要用户调整，改用 `Row` / `Col`。
- 不用：窄屏移动端，拖拽体验差，改为上下堆叠。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                 | 默认值或注意事项   |
| ------------------- | -------------------------- | ------------------ |
| `layout`            | `horizontal` / `vertical`  | 默认横向分栏       |
| `Panel.defaultSize` | 初始尺寸，数字或百分比     | 一般只在首屏生效   |
| `Panel.min` / `max` | 最小 / 最大尺寸            | 必须显式设置       |
| `Panel.resizable`   | 布尔，是否可拖拽           | 固定栏设 `false`   |
| `@resize`           | 拖拽中回调，参数为尺寸数组 | 高频，不要直接请求 |
| `@resizeEnd`        | 拖拽结束                   | 持久化尺寸放这里   |

## 使用规范

1. 按需引入 `import { Splitter } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 每个面板都要设置 `min`，否则可拖到 0 宽且无法再拖回。
3. 尺寸持久化写在 `@resizeEnd`，`@resize` 中只做轻量同步。
4. 容器必须有明确高度（如 `100vh` 计算值），否则面板高度塌陷。
5. 面板内滚动区域自行设 `overflow: auto`，不要依赖外层滚动。
6. 该组件在较新版本才提供，是否可用以安装版本为准。

## 反例

```vue
<!-- 错误：未设置 min，用户可以把左栏拖到 0 且无法恢复 -->
<a-splitter>
  <a-splitter-panel><div>左</div></a-splitter-panel>
  <a-splitter-panel><div>右</div></a-splitter-panel>
</a-splitter>
```

## 示例

```vue
<script setup lang="ts">
import { Splitter } from 'ant-design-vue'

// 拖拽结束再持久化，避免高频写入
const onResizeEnd = (sizes: number[]) => {
  localStorage.setItem('split-size', JSON.stringify(sizes))
}
</script>

<template>
  <a-splitter style="height: calc(100vh - 64px)" @resizeEnd="onResizeEnd">
    <a-splitter-panel :default-size="280" :min="200" :max="480">
      <div style="overflow: auto; height: 100%">列表</div>
    </a-splitter-panel>
    <a-splitter-panel :min="360">
      <div style="overflow: auto; height: 100%">详情</div>
    </a-splitter-panel>
  </a-splitter>
</template>
```
