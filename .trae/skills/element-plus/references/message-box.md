---
skill: element-plus
title: MessageBox
category: 反馈
names: [MessageBox]
summary: 模态确认框，confirm 返回 Promise，取消与关闭都会 reject，必须 try/catch
---

# `MessageBox`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

弹出必须做出选择的模态对话框，用于二次确认（删除、发布、离开未保存页面）。它比 `Dialog` 轻：无需在模板里维护显隐与按钮，调用即返回 Promise，适合散落在各个事件处理函数里的确认动作。

## 何时使用 / 何时不用

- 用：删除、禁用、批量操作前的二次确认。
- 用：有未保存修改时拦截路由跳转或弹窗关闭。
- 用：需要用户输入一段文本才能继续（`prompt`，需配 `inputValidator`）。
- 不用：需要展示表单或多字段编辑，改用 `Dialog`。
- 不用：只是告知结果，用 `ElMessage`，不要用确认框增加点击成本。

## 关键 API

| 属性 / 事件 / 插槽                       | 说明与取值                               | 默认值或注意事项                          |
| ---------------------------------------- | ---------------------------------------- | ----------------------------------------- |
| `ElMessageBox.confirm(msg, title, opts)` | 确认框，返回 `Promise<'confirm'>`        | 必须 `await` + `try/catch`                |
| `type`                                   | `success` / `warning` / `info` / `error` | 危险操作固定用 `warning` 或 `error`       |
| `confirmButtonText`                      | 主按钮文案                               | 必须动词化，如「删除」而非「确定」        |
| `cancelButtonText`                       | 次按钮文案                               | 默认「取消」                              |
| `distinguishCancelAndClose`              | 区分取消与右上角关闭                     | 默认 `false`，需要在 `catch` 里判断时开启 |
| `dangerouslyUseHTMLString`               | 允许 HTML 内容                           | 默认 `false`；用户可控内容禁止开启        |
| `beforeClose`                            | 关闭前拦截 `(action, instance, done)`    | 异步校验或提交时用，记得调用 `done()`     |
| `closeOnClickModal`                      | 点击遮罩关闭                             | 默认 `true`，危险确认建议设 `false`       |

## 使用规范

1. `confirm` 的 Promise 在取消/关闭时 reject，必须 `try/catch`，`catch` 里静默 `return`，不能继续执行删除。
2. 危险操作的主按钮文案必须写明动作（「删除」「停用」），禁止用模糊的「确定」。
3. 只有需要区分「取消」与「关闭」时才开 `distinguishCancelAndClose`，否则 `catch` 里无需判断。
4. 文案必须包含对象与后果（「删除订单 #123 后将不可恢复」），不要只写「确定删除吗」。
5. 禁止在 `confirm` 之后直接串联多个请求，先关闭确认框再发请求，失败用 `ElMessage` 反馈。
6. 同一动作不要既用 `Popconfirm` 又用 `MessageBox`，交互层级混乱且会弹两次。

## 反例

```vue
<!-- 错误：没有 try/catch，用户点取消会抛未捕获异常，且随后仍执行删除 -->
<script setup lang="ts">
async function remove(id: string) {
  await ElMessageBox.confirm('确认删除？', '提示') // 取消即 reject
  await api.remove(id)
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps<{ orderNo: string; id: string }>()
const emit = defineEmits<{ removed: [id: string] }>()

async function remove() {
  try {
    await ElMessageBox.confirm(`删除订单 ${props.orderNo} 后将不可恢复，确认删除？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      closeOnClickModal: false,
    })
  } catch {
    return // 取消或关闭，直接结束
  }
  emit('removed', props.id)
  ElMessage.success('已删除')
}
</script>

<template>
  <el-button type="danger" plain @click="remove">删除</el-button>
</template>
```
