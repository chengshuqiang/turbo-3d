---
skill: ant-design-vue
title: Notification
category: 反馈 Feedback
names: [Notification]
summary: 右上角通知提示，用 open 传 message 与 description，异步任务用同一个 key 从进度更新为结果。
---

# `Notification`

> 返回目录：[index.md](../index.md)

## 用途

在页面角落展示带标题、描述与操作按钮的异步结果，解决「message 太轻、Alert 又不适合跨页面」的信息传达。视觉上是右上角堆叠的卡片提示。

## 何时使用 / 何时不用

- 用：后台任务完成（导入结果、导出链接）。
- 用：需要用户知晓并可能采取动作的异步事件。
- 不用：普通操作成败的即时反馈，改用 `message`。
- 不用：页面内需要常驻阅读的说明，改用 `Alert`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项   |
| ------------------ | ----------------------------- | ------------------ |
| `message`          | 通知标题                      | 必填，写结论       |
| `description`      | 正文说明                      | 可放链接与细节     |
| `placement`        | `topRight` / `bottomRight` 等 | 默认右上角         |
| `duration`         | 自动关闭秒数                  | 重要通知设 0       |
| `btn`              | 自定义操作按钮                | 需要引导操作时使用 |
| `key`              | 复用同一条通知                | 进度转结果时使用   |

## 使用规范

1. 优先通过 `App.useApp()` 取实例，静态调用不继承主题与语言。
2. 标题写结论，描述写细节与下一步，不要整段错误堆在标题里。
3. 异步任务用同一个 `key` 从「进行中」更新为结果，避免两条并存。
4. 需要用户处理的通知把 `duration` 设为 0，并提供关闭方式。
5. 同一时刻通知不超过三条，批量场景要合并汇总。
6. 移动端调整 `placement` 到底部，避免遮挡状态栏。

## 反例

```ts
// 错误：进度与结果各用一条通知，且没有 key，用户会看到两条
import { notification } from 'ant-design-vue'
notification.open({ message: '正在导入…' })
await importFile()
notification.success({ message: '导入完成' })
```

## 示例

```ts
// 组件内：用同一 key 把进度原地更新为结果
import { App } from 'ant-design-vue'

const { notification } = App.useApp()

const runImport = async (file: File) => {
  const key = 'import'
  notification.open({ key, message: '正在导入', description: file.name, duration: 0 })
  try {
    const res = await upload(file)
    notification.success({
      key,
      message: '导入完成',
      description: `成功 ${res.ok} 条`,
      duration: 8,
    })
  } catch {
    notification.error({
      key,
      message: '导入失败',
      description: '请检查文件格式后重试',
      duration: 0,
    })
  }
}
```
