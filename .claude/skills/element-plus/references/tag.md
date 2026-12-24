---
skill: element-plus
title: Tag
category: 数据展示
names: [Tag]
summary: 状态与标签标记，type 表达语义，可关闭标签需先改数据源再发请求
---

# `Tag`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

用小圆角标签表达状态、分类或已选项，如「已支付」「内部」「Vue」。支持语义色（`type`）、可关闭（`closable`）、描边与圆角形态，是列表与详情里最常见的状态载体。

## 何时使用 / 何时不用

- 用：表格 / 详情页的状态列（配合 `type` 映射语义）。
- 用：已选筛选项、关键词标签，允许用户逐个删除。
- 用：内容分类标记（多个标签并列）。
- 不用：承载主操作或页面跳转，改用 `Button` / `Link`。
- 不用：需要一整条提示信息，用 `Alert`；需要计数角标，用 `Badge`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                            | 默认值或注意事项                       |
| ------------------ | ----------------------------------------------------- | -------------------------------------- |
| `type`             | `primary` / `success` / `info` / `warning` / `danger` | 默认 `primary`，必须与业务语义一致     |
| `effect`           | `dark` / `light` / `plain`                            | 默认 `light`，全站统一一种             |
| `closable`         | 显示关闭按钮                                          | 默认 `false`                           |
| `size`             | `large` / `default` / `small`                         | 表格内建议 `small`                     |
| `round` / `hit`    | 圆角 / 高亮描边                                       | 默认 `false`，`hit` 用于强调当前项     |
| `color`            | 自定义背景色                                          | 设置后 `type` 语义色被覆盖，慎用       |
| `@close`           | 关闭时触发                                            | 必须在这里同步数据源，不能只靠视觉消失 |
| `@click`           | 点击标签                                              | 可跳转筛选，需补键盘可达性             |

## 使用规范

1. `type` 必须与业务语义建立固定映射（成功绿、警告橙、失败红），不要随手用色导致读者误判。
2. 可关闭标签的 `@close` 里必须先更新数据源（数组 / 接口），只让视觉消失会导致数据与界面不一致。
3. `color` 会覆盖 `type` 的主题色，且在暗色主题下对比度容易不足，优先使用 `type`。
4. 标签文案控制在 6 个汉字以内，超长会撑破表格列宽，必要时用 `Tooltip` 展示全称。
5. 表格内统一 `size="small"`，否则行高被撑大，密集表格会显得笨重。
6. 点击标签做筛选时必须同时支持键盘（`tabindex` + 回车），纯 `@click` 的 `Tag` 键盘不可达。

## 反例

```vue
<!-- 错误：只从界面上移除标签，没有同步数据源，刷新后又出现 -->
<el-tag v-for="(item, i) in tags" :key="item" closable @close="tags.splice(i, 1)" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const tags = ref<string[]>(['重要', '内部', '待复核'])

// 先更新数据源，再同步后端
async function removeTag(tag: string) {
  tags.value = tags.value.filter((item) => item !== tag)
  try {
    await api.removeTag(tag)
  } catch {
    tags.value.push(tag) // 失败回滚
    ElMessage.error('删除失败，已恢复')
  }
}

const statusMap = {
  paid: { text: '已支付', type: 'success' },
  pending: { text: '待支付', type: 'warning' },
  closed: { text: '已关闭', type: 'info' },
} as const
</script>

<template>
  <el-tag v-for="tag in tags" :key="tag" size="small" closable @close="removeTag(tag)">{{
    tag
  }}</el-tag>

  <!-- 状态标签统一走映射，避免各页写法不一 -->
  <el-tag :type="statusMap.paid.type" effect="light">{{ statusMap.paid.text }}</el-tag>
</template>
```
