---
skill: element-plus
title: ElNotification
category: 指令与服务式 API
names: [ElNotification]
summary: 角落通知服务 API，带标题与正文，高频事件需按 id 去重避免无限堆叠
---

# `ElNotification`

> Element Plus（element-plus）· 分类：指令与服务式 API · [返回目录](../index.md)

## 用途

以函数方式在屏幕角落弹出带标题、正文与图标的通知卡片，停留时间较长。适合与当前操作无关但需要告知的事件：异步任务完成、系统公告、实时告警。

## 何时使用 / 何时不用

- 用：后台任务完成（导出、导入、审核）需要用户处理结果。
- 用：WebSocket / 轮询推送的新消息、告警。
- 用：需要标题 + 正文两段信息，`ElMessage` 放不下。
- 不用：当前操作的即时反馈，用 `ElMessage`。
- 不用：必须阻断用户的确认，用 `ElMessageBox`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                                                | 默认值或注意事项                          |
| --------------------- | --------------------------------------------------------- | ----------------------------------------- |
| `title` / `message`   | 标题与正文                                                | 标题写结论，正文写下一步                  |
| `type`                | `success` / `warning` / `info` / `error`                  | 决定图标与配色                            |
| `duration`            | 停留毫秒，`0` 常驻                                        | 默认 `4500`；告警建议 `0`                 |
| `position`            | `top-right` / `top-left` / `bottom-right` / `bottom-left` | 默认 `top-right`                          |
| `id`                  | 通知唯一标识                                              | 相同 `id` 可复用 / 更新，高频事件用它去重 |
| `onClick` / `onClose` | 点击 / 关闭回调                                           | 点击跳转详情                              |
| `showClose`           | 关闭按钮                                                  | 默认 `true`                               |
| `offset`              | 距边缘偏移                                                | 顶部有固定导航时需加大                    |

## 使用规范

1. 高频推送必须传 `id` 去重（或业务侧记录已提示集合），否则角落会无限堆叠。
2. `duration: 0` 的常驻通知必须能手动关闭，并保证不会被大量创建。
3. 全站统一一个 `position`，混用会让用户找不到通知。
4. 标题写结论（「导出完成」），正文写下一步（「点击下载」），正文不超过两行。
5. 禁止用 `dangerouslyUseHTMLString` 渲染用户可控内容，存在 XSS 风险。
6. 同时存在的通知建议不超过 3 条，超出时主动合并或 `closeAll()`。

## 反例

```vue
<!-- 错误：每条推送都新建通知且没有 id 去重，一秒内堆满整个右上角 -->
<script setup lang="ts">
socket.on('alert', (msg) => {
  ElNotification({ title: '告警', message: msg.text, type: 'warning', duration: 0 })
})
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ElNotification } from 'element-plus'

// 用业务 id 作为通知 id，重复事件只保留一条
function notifyTaskDone(taskId: string, fileName: string) {
  ElNotification({
    id: `task-${taskId}`,
    title: '导出完成',
    message: `${fileName} 已生成，点击查看下载列表。`,
    type: 'success',
    duration: 0,
    showClose: true,
    offset: 72, // 避开 60px 固定顶栏
    onClick: () => window.open('/exports', '_blank', 'noopener'),
  })
}
</script>

<template>
  <el-button @click="notifyTaskDone('t-1', '订单明细.xlsx')">模拟导出完成</el-button>
</template>
```
