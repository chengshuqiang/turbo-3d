---
skill: element-plus
title: Tooltip
category: 反馈
names: [Tooltip]
summary: 短文本悬浮提示，补充图标按钮语义与截断文本全文，禁用元素需外包一层
---

# `Tooltip`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

鼠标悬浮或键盘聚焦时，在元素旁弹出一行短文本，用来解释纯图标按钮的含义、展示被截断文本的完整内容、或补充字段说明。它不改变布局，是最轻量的信息补充手段。

## 何时使用 / 何时不用

- 用：纯图标按钮必须有 `Tooltip` 说明动作，否则用户只能靠猜。
- 用：表格中会被截断的文本，悬浮看全文。
- 用：表单项标签旁解释字段口径、单位。
- 不用：内容超过两行或需要交互（按钮、链接），改用 `Popover`。
- 不用：移动端主要操作路径，触屏没有 hover，应改用常驻说明文字。

## 关键 API

| 属性 / 事件 / 插槽          | 说明与取值                                                 | 默认值或注意事项                            |
| --------------------------- | ---------------------------------------------------------- | ------------------------------------------- |
| `content`                   | 提示文本                                                   | 与 `#content` 插槽二选一                    |
| `placement`                 | `top` / `bottom` / `left` / `right` 及 `*-start` / `*-end` | 默认 `bottom`，表格底部行用 `top`           |
| `effect`                    | `dark` / `light`                                           | 默认 `dark`                                 |
| `trigger`                   | `hover` / `click` / `focus` / `contextmenu`                | 默认 `hover`；图标按钮加上 `focus` 支持键盘 |
| `disabled`                  | 禁用提示                                                   | 默认 `false`，可用于条件关闭                |
| `show-after` / `hide-after` | 显示 / 隐藏延迟（ms）                                      | 默认 `0`，列表内可设 100~200 减少抖动       |
| `raw-content`               | 按 HTML 渲染内容                                           | 默认 `false`；用户可控内容禁止开启          |
| `#default`                  | 触发元素                                                   | 只能一个根节点                              |

## 使用规范

1. 触发元素禁用（`disabled`）时事件不会派发，必须在外层包一个 `span` 再把 `Tooltip` 挂到 `span` 上。
2. 纯图标按钮必须同时具备 `aria-label` 与 `Tooltip`，读屏用户读不到悬浮提示。
3. 文案控制在一行（≤ 20 字），超长改用 `Popover` 或直接展示正文。
4. 表格/列表中大量使用时设置 `show-after`，避免鼠标划过时浮层连闪。
5. 禁止用 `raw-content` 渲染用户输入，存在 XSS 风险；需要富文本时用 `#content` 插槽写死结构。
6. `placement` 显式指定：右对齐列用 `left`，表头用 `top`，避免浮层溢出视口被裁切。

## 反例

```vue
<!-- 错误：给 disabled 的按钮直接包 Tooltip，事件不触发，提示永远不显示 -->
<el-tooltip content="无权限操作">
  <el-button disabled>删除</el-button>
</el-tooltip>
```

## 示例

```vue
<script setup lang="ts">
import { Delete, Edit } from '@element-plus/icons-vue'

const props = defineProps<{ canEdit: boolean }>()
</script>

<template>
  <!-- 禁用态外层包 span，保证 Tooltip 能收到事件 -->
  <el-tooltip content="无权限修改" placement="top" :disabled="canEdit">
    <span class="icon-btn-wrap">
      <el-button :icon="Edit" :disabled="!canEdit" aria-label="编辑" />
    </span>
  </el-tooltip>

  <el-tooltip content="删除该记录" placement="top" :show-after="150">
    <el-button :icon="Delete" type="danger" plain aria-label="删除" />
  </el-tooltip>
</template>
```
