---
skill: element-plus
title: ElMessageBox
category: 指令与服务式 API
names: [ElMessageBox]
summary: 确认框服务 API，confirm 成功返回 confirm 字符串，取消与关闭都会 reject
---

# `ElMessageBox`

> Element Plus（element-plus）· 分类：指令与服务式 API · [返回目录](../index.md)

## 用途

以函数方式弹出模态对话框，完成「确认 / 取消」「输入一段内容再继续」这类必须打断的交互。`confirm`、`alert`、`prompt` 三个方法覆盖绝大多数确认场景，返回 Promise 便于串行编排。

## 何时使用 / 何时不用

- 用：删除、发布、停用等不可逆操作前的二次确认。
- 用：需要用户输入原因才能继续（`prompt` + `inputValidator`）。
- 用：封装统一的业务确认（整个项目共用一套按钮文案与样式）。
- 不用：需要填多个字段的表单，用 `Dialog`。
- 不用：只是告知结果，用 `ElMessage`。

## 关键 API

| 属性 / 事件 / 插槽                       | 说明与取值                               | 默认值或注意事项                           |
| ---------------------------------------- | ---------------------------------------- | ------------------------------------------ |
| `confirm(message, title, options)`       | 确认框                                   | resolve 为 `'confirm'`，取消 / 关闭 reject |
| `alert(message, title, options)`         | 只有一个按钮                             | 关闭 resolve                               |
| `prompt(message, title, options)`        | 带输入框                                 | 值为 `{ value, action }`                   |
| `type`                                   | `success` / `warning` / `info` / `error` | 危险操作用 `warning`                       |
| `confirmButtonText` / `cancelButtonText` | 按钮文案                                 | 动词化，避免「确定」                       |
| `distinguishCancelAndClose`              | 区分取消与关闭                           | 默认 `false`，需要在 catch 里判断时开启    |
| `beforeClose(action, instance, done)`    | 关闭前拦截                               | 异步校验时使用，务必调用 `done()`          |
| `closeOnClickModal`                      | 点击遮罩关闭                             | 默认 `true`，危险确认设 `false`            |

## 使用规范

1. 禁止裸 `await ElMessageBox.confirm(...)`：取消、右上角关闭、按 ESC 都会 reject，会产生未捕获异常。
2. `catch` 里必须 `return`，不能让后续删除逻辑继续执行。
3. 需要区分「用户点了取消」与「点了关闭 / ESC」，开启 `distinguishCancelAndClose` 并在 `catch` 里判断 `action`。
4. 文案包含对象与后果（「删除订单 #123 后不可恢复」），主按钮写具体动作。
5. `prompt` 必须配 `inputValidator`，否则用户能提交空值或非法内容。
6. 同一动作不要既用 `Popconfirm` 又用 `MessageBox`，会出现两次确认。

## 反例

```vue
<!-- 错误：裸 await，用户点取消时抛出未捕获异常，且后面的删除仍会执行 -->
<script setup lang="ts">
async function remove(id: string) {
  await ElMessageBox.confirm('确认删除？', '提示')
  await api.remove(id)
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'

// 封装统一的项目级确认
async function confirmAction(message: string, title = '操作确认') {
  try {
    await ElMessageBox.confirm(message, title, {
      type: 'warning',
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      closeOnClickModal: false,
      distinguishCancelAndClose: true,
    })
    return true
  } catch {
    return false // 取消与关闭都视为放弃
  }
}

async function remove(id: string) {
  const ok = await confirmAction(`删除订单 ${id} 后不可恢复，确认删除？`, '删除确认')
  if (!ok) return
  await api.remove(id)
  ElMessage.success('已删除')
}
</script>

<template>
  <el-button type="danger" @click="remove('A1024')">删除</el-button>
</template>
```
