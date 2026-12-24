---
skill: ant-design-vue
title: Tag
category: 数据展示 Data Display
names: [Tag]
summary: 状态标签用 color 表达语义，可关闭标签在 close 里先改数据源再请求，颜色映射集中维护。
---

# `Tag`

> 返回目录：[index.md](../index.md)

## 用途

以小块标签标注状态、分类或属性，解决状态在列表中快速可辨的问题。视觉上是带底色的小圆角矩形，可选关闭按钮。

## 何时使用 / 何时不用

- 用：订单状态、审批结果的语义标注。
- 用：多值属性（标签、分类）的罗列。
- 不用：数字角标，改用 `Badge`。
- 不用：可点击的筛选项切换，改用 `Segmented`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值             | 默认值或注意事项           |
| ------------------ | ---------------------- | -------------------------- |
| `color`            | 预设色名或十六进制色值 | 语义色统一用预设名         |
| `closable`         | 布尔，显示关闭按钮     | 关闭后需自行删除数据       |
| `@close`           | 关闭回调               | 需阻止默认隐藏时用事件对象 |
| `bordered`         | 布尔，是否显示边框     | 浅色标签建议开启           |
| `icon`             | 前置图标               | 状态类标签可加图标         |
| `CheckableTag`     | 可选中标签             | 传 `checked` 与 `@change`  |

## 使用规范

1. 按需引入 `import { Tag } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 状态到颜色的映射集中写在对象里，不要在模板里散写 `color="red"`。
3. 可关闭标签在 `@close` 中先更新数据源再发请求，失败需回滚。
4. 语义色不能只靠颜色区分，需配文字或图标，满足色觉无障碍。
5. 标签过多时保留前 3 个并显示 `+N`，避免撑高表格行。
6. 需要点击跳转时把标签包在链接里，标签本身不是交互元素。

## 反例

```vue
<!-- 错误：颜色散写，且关闭标签不删数据，视觉上关掉但数据仍在 -->
<a-tag closable color="#87d068">已通过</a-tag>
<a-tag closable color="red">已拒绝</a-tag>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Tag } from 'ant-design-vue'

// 状态到颜色的映射集中维护
const colorMap: Record<string, string> = { paid: 'green', unpaid: 'orange' }
const tags = ref([
  { id: 1, text: '已付款', status: 'paid' },
  { id: 2, text: '待付款', status: 'unpaid' },
])

// 先改数据源再发请求
const onClose = async (id: number) => {
  tags.value = tags.value.filter((t) => t.id !== id)
  await fetch(`/api/tags/${id}`, { method: 'DELETE' })
}
</script>

<template>
  <a-tag v-for="t in tags" :key="t.id" :color="colorMap[t.status]" closable @close="onClose(t.id)">
    {{ t.text }}
  </a-tag>
</template>
```
