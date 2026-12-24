---
skill: element-plus
title: ElMessage
category: 指令与服务式 API
names: [ElMessage]
summary: 轻量消息服务 API，success 等快捷方法返回实例，高频场景开 grouping 合并
---

# `ElMessage`

> Element Plus（element-plus）· 分类：指令与服务式 API · [返回目录](../index.md)

## 用途

以函数调用方式在顶部弹出一条自动消失的提示，不打断当前操作。它是所有「操作结果反馈」的默认选择：保存成功、请求失败、复制完成。返回实例可手动 `close()`。

## 何时使用 / 何时不用

- 用：接口调用成功 / 失败的即时反馈。
- 用：需要在任意 JS 逻辑（拦截器、工具函数）中提示，而不依赖模板。
- 用：需要统一项目内的提示文案与类型规范。
- 不用：表单字段错误，用 `Form` 的行内校验提示。
- 不用：需要用户确认，用 `ElMessageBox`；需要标题 + 描述，用 `ElNotification`。

## 关键 API

| 属性 / 事件 / 插槽                       | 说明与取值               | 默认值或注意事项               |
| ---------------------------------------- | ------------------------ | ------------------------------ |
| `ElMessage(msg)`                         | 普通信息提示             | 等价于 `type: 'info'`          |
| `success` / `error` / `warning` / `info` | 快捷方法                 | 返回实例，可 `.close()`        |
| `duration`                               | 停留毫秒，`0` 不自动关闭 | 默认 `3000`；错误建议 5000     |
| `grouping`                               | 相同内容合并             | 默认 `false`；高频触发必须开启 |
| `showClose`                              | 显示关闭按钮             | 默认 `false`                   |
| `offset`                                 | 距顶部距离               | 默认 `16`，有固定页头需加大    |
| `onClose`                                | 关闭回调                 | 串联后续动作时使用             |
| `ElMessage.closeAll()`                   | 立即关闭全部             | 路由切换、重置场景清理残留     |

## 使用规范

1. 一次操作只提示一条，禁止「保存成功」+「列表已刷新」连发两条。
2. 循环或高频事件必须开 `grouping: true`，或在聚合后只提示一次，否则瞬间刷屏。
3. 错误文案要业务化并给出原因（「库存不足，最多购买 3 件」），禁止直接抛接口原文。
4. `type` 与语义严格对应：`error` 只用于失败，`warning` 用于已完成但有风险。
5. 表单校验失败不要只弹 `ElMessage`，必须让 `Form` 展示行内错误提示并滚动到首个错误。
6. 路由切换或组件卸载前调用 `ElMessage.closeAll()`，避免旧页面提示残留到新页面。

## 反例

```vue
<!-- 错误：在循环中逐条提示，一次批量操作弹出几十条 -->
<script setup lang="ts">
function saveAll(rows: Row[]) {
  rows.forEach(async (row) => {
    await api.save(row)
    ElMessage.success('保存成功')
  })
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ElMessage } from 'element-plus'

// 统一封装：业务化文案 + 合并 + 错误长停留
const toast = {
  ok: (text = '操作成功') => ElMessage.success({ message: text, grouping: true }),
  fail: (text = '操作失败，请稍后重试') =>
    ElMessage.error({ message: text, duration: 5000, showClose: true, grouping: true }),
}

async function save(rows: { id: string }[]) {
  try {
    await Promise.all(rows.map((row) => api.save(row))) // 聚合请求
    toast.ok(`已保存 ${rows.length} 条`) // 只提示一次
  } catch {
    toast.fail('部分数据保存失败，请重试')
  }
}
</script>

<template>
  <el-button type="primary" @click="save([{ id: '1' }, { id: '2' }])">批量保存</el-button>
</template>
```
