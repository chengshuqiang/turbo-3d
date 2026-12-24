---
skill: ant-design-vue
title: Popconfirm
category: 反馈 Feedback
names: [Popconfirm]
summary: 行内二次确认气泡，title 写问题、confirm 执行动作，危险操作用 ok-type="danger" 而非改颜色。
---

# `Popconfirm`

> 返回目录：[index.md](../index.md)

## 用途

在触发元素旁弹出轻量确认气泡，避免破坏性操作被误触，解决「Modal 太重、直接执行又危险」的问题。视觉上是带两个按钮的小浮层。

## 何时使用 / 何时不用

- 用：表格行内删除、批量移除。
- 用：不可撤销的状态变更。
- 不用：需要说明影响范围与关联数据，改用 `Modal.confirm`。
- 不用：普通提示文案，改用 `Tooltip`。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                  | 默认值或注意事项           |
| ----------------------- | --------------------------- | -------------------------- |
| `title`                 | 确认问题文案                | 必填，用疑问句             |
| `description`           | 补充说明                    | 交代影响与后果             |
| `@confirm` / `@cancel`  | 确认 / 取消回调             | 异步请求在 `@confirm` 发起 |
| `okType`                | 确认按钮类型                | 危险操作设 `danger`        |
| `open`                  | 受控展开，配 `v-model:open` | 异步操作后需自行关闭       |
| `okText` / `cancelText` | 按钮文案                    | 写清动作词而非「确定」     |

## 使用规范

1. 按需引入 `import { Popconfirm } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `@confirm` 不会自动关闭浮层，异步成功后要把受控 `open` 置为 `false`。
3. 确认按钮文案写清动作（如「删除」），不要只写「确定」。
4. 危险操作同时给触发按钮与 `ok-type` 加 `danger`，保持一致语义。

## 反例

```vue
<!-- 错误：危险操作没设 danger，异步完成后不关闭受控浮层 -->
<a-popconfirm title="确认删除？" :open="open" @confirm="remove">
  <a-button>删除</a-button>
</a-popconfirm>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Popconfirm, message } from 'ant-design-vue'

const open = ref(false)
const loading = ref(false)

// 异步删除：成功后关闭浮层
const remove = async () => {
  loading.value = true
  try {
    await new Promise((r) => setTimeout(r, 400))
    message.success('已删除')
    open.value = false
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-popconfirm
    v-model:open="open"
    title="确认删除该记录？"
    description="删除后不可恢复"
    ok-text="删除"
    ok-type="danger"
    :disabled="loading"
    @confirm="remove"
  >
    <a-button danger size="small">删除</a-button>
  </a-popconfirm>
</template>
```
