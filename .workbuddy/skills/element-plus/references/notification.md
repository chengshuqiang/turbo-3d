---
skill: element-plus
title: Notification
category: 反馈
names: [Notification]
summary: 右上角带标题与描述的通知卡片，用于异步任务结果与系统级提醒
---

# `Notification`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

在屏幕角落弹出一张带标题、正文、可选图标与关闭按钮的通知卡片，停留时间比 `Message` 长。适合「信息量超过一行」或「用户可能不在当前操作上」的异步结果，例如后台导出完成、审批状态变更。

## 何时使用 / 何时不用

- 用：异步长任务完成（导出、批量导入）后通知用户去下载或查看。
- 用：需要在标题里写结论、正文里写细节的两段式提示。
- 用：系统级提醒（新消息、待办到期），与当前页面操作无关。
- 不用：当前操作结果的即时反馈（保存成功），用 `ElMessage`。
- 不用：必须阻断并确认的内容，用 `ElMessageBox` 或 `Dialog`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                                                | 默认值或注意事项                                          |
| --------------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| `title`               | 通知标题                                                  | 建议一句话结论，如「导出完成」                            |
| `message`             | 正文内容                                                  | 只能用字符串或 VNode；富文本需 `dangerouslyUseHTMLString` |
| `type`                | `success` / `warning` / `info` / `error`                  | 决定图标与配色                                            |
| `duration`            | 停留毫秒，`0` 为常驻                                      | 默认 `4500`；错误类信息建议 `0` 手动关闭                  |
| `position`            | `top-right` / `top-left` / `bottom-right` / `bottom-left` | 默认 `top-right`                                          |
| `showClose`           | 显示关闭按钮                                              | 默认 `true`                                               |
| `onClick` / `onClose` | 点击 / 关闭回调                                           | 点击跳转详情页的入口                                      |
| `offset`              | 距边缘偏移                                                | 顶部有固定导航时需加大                                    |

## 使用规范

1. 全局只允许一个通知方向（通常右上），不要在项目里混用四种 `position`。
2. 高频事件必须按业务 `id` 去重（自己维护 Map 记录已提示的 id），否则右上角会堆叠刷屏。
3. `duration` 设 `0` 的通知必须提供服务式关闭（返回实例的 `close()`）或 `showClose`，避免永久占屏。
4. 标题写结论、正文写下一步，正文不要超过两行；更多内容引导用户进详情页。
5. 禁止用 `dangerouslyUseHTMLString` 渲染用户可控字符串，存在 XSS 风险。
6. 常驻通知数量上限自行控制（建议 ≤ 3 条），超出时主动 `closeAll()` 或合并。

## 反例

```vue
<!-- 错误：WebSocket 每来一条消息就弹一条，无去重，右上角瞬间刷屏 -->
<script setup lang="ts">
socket.on('message', (msg) => {
  ElNotification({ title: '新消息', message: msg.text, type: 'info' })
})
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ElNotification } from 'element-plus'

// 记录已提示过的任务，避免重复弹出
const notified = new Set<string>()

function notifyExportDone(taskId: string, fileName: string) {
  if (notified.has(taskId)) return
  notified.add(taskId)

  ElNotification({
    title: '导出完成',
    message: `文件 ${fileName} 已生成，点击查看下载列表。`,
    type: 'success',
    duration: 0, // 需要用户处理，常驻直到手动关闭
    showClose: true,
    onClick: () => {
      window.open('/exports', '_blank')
    },
  })
}
</script>

<template>
  <el-button @click="notifyExportDone('task-1', '订单明细.xlsx')">模拟导出完成</el-button>
</template>
```
