---
skill: element-plus
title: Splitter
category: 基础 / 布局 / 配置
names: [Splitter]
summary: 可拖拽分栏容器（2.9+），每个面板设最小尺寸，避免拖到 0 后无法恢复
---

# `Splitter`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

把区域分成左右（或上下）两块，中间的分隔条可以拖拽调整比例，适合「左树右表」「代码 + 预览」「列表 + 详情」这类需要用户自定比例的布局。它只负责尺寸分配，不负责内容。

## 何时使用 / 何时不用

- 用：左侧目录 / 右侧内容，用户希望自己调整宽度。
- 用：左右两个面板都需要经常查看（树 + 详情）。
- 用：上下分屏的日志 / 图表对比。
- 不用：比例固定的简单两栏，用 CSS Grid / flex 更轻。
- 不用：需要面板折叠成抽屉，用 `Drawer` 或自己加折叠按钮。

## 关键 API

| 属性 / 事件 / 插槽            | 说明与取值                      | 默认值或注意事项                 |
| ----------------------------- | ------------------------------- | -------------------------------- |
| `layout`                      | `horizontal` / `vertical`       | 默认 `horizontal`（左右分栏）    |
| `SplitterPanel` `size`        | 初始尺寸（px 或百分比）         | 未设置时平分                     |
| `SplitterPanel` `min`         | 最小尺寸                        | 必须设置，否则能拖到 0 无法恢复  |
| `SplitterPanel` `max`         | 最大尺寸                        | 需要限制某个面板不占满时使用     |
| `SplitterPanel` `collapsible` | 可折叠                          | 默认 `false`，折叠后需能再次展开 |
| `@resize`                     | 拖拽过程中触发 `(index, sizes)` | 高频事件，禁止在其中发请求       |
| `@resize-end`                 | 拖拽结束触发                    | 需要持久化比例时写在这里         |

## 使用规范

1. 每个 `SplitterPanel` 必须设 `min`（宽度或高度），否则用户拖到 0 后分隔条无法再拖回来。
2. 容器必须有确定高度（`height: 100%` 或固定 px），否则纵向分栏无法计算。
3. 面板内不要再套一层大滚动容器，滚动交给面板自身，否则出现双滚动条。
4. `@resize` 高频触发，只做必要的样式更新；持久化用户比例放 `@resize-end`。
5. 该组件在 2.9+ 才提供，升级前先确认项目版本，低版本需自研或用第三方库。
6. 拖拽条的可访问性较差，重要比例（如编辑器分屏）要提供键盘可用的重置 / 预设按钮。

## 反例

```vue
<!-- 错误：面板没有最小尺寸，用户可以把左栏拖成 0 且再也拖不回来 -->
<el-splitter>
  <el-splitter-panel>目录</el-splitter-panel>
  <el-splitter-panel>内容</el-splitter-panel>
</el-splitter>
```

## 示例

```vue
<script setup lang="ts">
const LAYOUT_KEY = 'order-page-split'

// 读取上次保存的比例
const saved = Number(localStorage.getItem(LAYOUT_KEY)) || 280

function onResizeEnd(_index: number, sizes: number[]) {
  localStorage.setItem(LAYOUT_KEY, String(sizes[0])) // 只在结束时持久化
}
</script>

<template>
  <div class="splitter-box">
    <el-splitter @resize-end="onResizeEnd">
      <!-- 必须设置最小宽度，防止拖没 -->
      <el-splitter-panel :size="saved" :min="200" :max="480">
        <el-tree :data="[]" empty-text="暂无目录" />
      </el-splitter-panel>
      <el-splitter-panel :min="400">
        <div class="detail">详情内容</div>
      </el-splitter-panel>
    </el-splitter>
  </div>
</template>

<style scoped>
.splitter-box {
  height: 600px; /* 必须有确定高度 */
}
</style>
```
