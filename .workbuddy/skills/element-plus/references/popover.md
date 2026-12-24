---
skill: element-plus
title: Popover
category: 反馈
names: [Popover]
summary: 富内容浮层卡片，支持标题正文与表单，trigger 与 placement 必须显式声明
---

# `Popover`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

点击或悬浮元素后弹出一块可自定义的浮层内容，可以放多段文字、列表、甚至小型表单与按钮，比 `Tooltip` 承载更多信息。它是 `Tooltip` 的上层封装，额外提供 `title` 与更宽的默认尺寸。

## 何时使用 / 何时不用

- 用：点击头像弹出个人简介卡片、操作说明与快捷链接。
- 用：浮层里需要按钮或选择器（如筛选设置、列显示设置）。
- 用：信息量超过 2 行、需要标题 + 正文结构。
- 不用：纯短文本提示（≤ 1 行），用 `Tooltip`，更轻且不会误触。
- 不用：需要用户填写多字段表单并提交，改用 `Dialog` / `Drawer`。

## 关键 API

| 属性 / 事件 / 插槽          | 说明与取值                                  | 默认值或注意事项                                 |
| --------------------------- | ------------------------------------------- | ------------------------------------------------ |
| `trigger`                   | `hover` / `click` / `focus` / `contextmenu` | 默认 `hover`；含按钮内容必须用 `click`           |
| `placement`                 | 浮层方向，如 `bottom-start`                 | 默认 `bottom`，靠边时换方向防溢出                |
| `title`                     | 浮层标题                                    | 也可用 `#default` 完全自定义内容                 |
| `width`                     | 浮层宽度                                    | 默认 `150`（像素），内容复杂需显式加大           |
| `content`                   | 纯文本内容                                  | 与默认插槽二选一                                 |
| `show-after` / `hide-after` | 显示 / 隐藏延迟（ms）                       | 避免鼠标划过时频繁闪烁                           |
| `teleported`                | 挂载到 body                                 | 默认 `true`；被 `overflow` 容器裁切时保持 `true` |
| `#reference`                | 触发元素                                    | 必须唯一，禁用元素需外包 `span`                  |

## 使用规范

1. `trigger` 必须显式声明；浮层内含按钮/输入框时用 `click`，hover 会在鼠标移入时消失导致点不到。
2. `placement` 显式指定，表格最后一行或右边缘要用 `top` / `*-end`，否则浮层被裁切。
3. 浮层内的交互元素要限制数量（≤ 3 个），过多应改用独立页面或 `Drawer`。
4. `width` 必须显式设置（如 `260`），依赖默认 150px 会让中文文案频繁折行。
5. 浮层内容含表单时，关闭前校验并阻止误关（hover 触发时尤其危险），建议强制 `trigger="click"`。
6. 每个 `Popover` 都有独立 popper 实例，列表中大量使用时改为点击时再渲染内容，控制开销。

## 反例

```vue
<!-- 错误：浮层内放了按钮却用 hover 触发，鼠标移入浮层即消失，点不到按钮 -->
<el-popover title="快捷操作">
  <el-button size="small">复制链接</el-button>
  <template #reference>
    <el-icon><MoreFilled /></el-icon>
  </template>
</el-popover>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { MoreFilled } from '@element-plus/icons-vue'

const visible = ref(false)

function copyLink() {
  ElMessage.success('已复制链接')
  visible.value = false // 操作完成后主动关闭
}
</script>

<template>
  <!-- click 触发 + 显式宽度 + reference 唯一 -->
  <el-popover
    v-model:visible="visible"
    trigger="click"
    placement="bottom-end"
    title="快捷操作"
    :width="240"
  >
    <div class="pop-body">
      <p>把当前筛选条件分享给同事。</p>
      <el-button size="small" type="primary" @click="copyLink">复制链接</el-button>
    </div>
    <template #reference>
      <el-button :icon="MoreFilled" aria-label="更多操作" />
    </template>
  </el-popover>
</template>
```
