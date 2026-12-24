---
skill: element-plus
title: Message
category: 反馈
names: [Message]
summary: 顶部轻量消息提示，用于操作结果反馈，一次操作只提示一条并开启分组去重
---

# `Message`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

在视口顶部弹出一条短暂的消息，告知用户某个操作的结果（保存成功、请求失败、已复制）。它不打断操作、不需要用户关闭，通常 3 秒后自动消失，是后台系统里最常用的即时反馈。

## 何时使用 / 何时不用

- 用：表单保存、状态切换、复制/导出等操作成功后的即时反馈。
- 用：接口失败时给出可读的错误原因（而非直接弹原始报错）。
- 用：需要用户看到但不必处理的异步提示，配 `grouping` 合并同文案。
- 不用：必须让用户确认才能继续，用 `ElMessageBox.confirm`。
- 不用：需要在页面中常驻的规则说明，用 `Alert`；需要标题+描述+可点链接，用 `Notification`。

## 关键 API

| 属性 / 事件 / 插槽       | 说明与取值                               | 默认值或注意事项                       |
| ------------------------ | ---------------------------------------- | -------------------------------------- |
| `ElMessage.success(msg)` | 成功提示                                 | 同类还有 `error` / `warning` / `info`  |
| `type`                   | `success` / `warning` / `info` / `error` | 与 `success()` 等快捷方法二选一        |
| `duration`               | 停留毫秒，`0` 表示不自动关闭             | 默认 `3000`；错误提示可设 5000         |
| `showClose`              | 显示关闭按钮                             | 默认 `false`，长文案或错误提示建议开启 |
| `grouping`               | 相同内容合并为一条                       | 默认 `false`；循环或高频触发时必须开启 |
| `offset`                 | 距顶部距离                               | 默认 `16`，有固定页头时加大避免遮挡    |
| `onClose`                | 关闭回调                                 | 需要串联后续动作时使用                 |
| `ElMessage.closeAll()`   | 关闭全部消息                             | 路由切换时清理残留                     |

## 使用规范

1. 一次用户操作只提示一条消息，禁止「成功 + 已刷新」两条连发，噪音会淹没真实错误。
2. 禁止在循环或 `forEach` 里调用，必须开启 `grouping: true` 或聚合后只提示一次。
3. 错误提示要翻译成业务语言并带上下文（「订单状态已变更，请刷新」），禁止直接输出接口报错。
4. `type` 与语义一致：`error` 只用于失败，`warning` 用于有风险但已完成的动作。
5. 路由切换或组件卸载前调用 `ElMessage.closeAll()`，否则旧页面的提示会残留在新页面。
6. 不要把 `ElMessage` 当确认使用；它没有返回值，无法表达用户的选择。

## 反例

```vue
<!-- 错误：循环里逐条提示，一次操作瞬间刷屏 -->
<script setup lang="ts">
function saveAll(rows: Row[]) {
  rows.forEach(async (row) => {
    await api.save(row)
    ElMessage.success('保存成功') // 20 行 = 20 条提示
  })
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const saving = ref(false)

async function save() {
  saving.value = true
  try {
    // 真实项目：await api.save(form)
    await new Promise((resolve) => setTimeout(resolve, 400))
    ElMessage.success({ message: '已保存', grouping: true })
  } catch (error) {
    // 转成业务语言并展示原因
    ElMessage.error({ message: '保存失败：网络异常，请稍后重试', duration: 5000, showClose: true })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-button type="primary" :loading="saving" @click="save">保存</el-button>
</template>
```
