---
skill: ant-design-vue
title: Message
category: 反馈 Feedback
names: [Message]
summary: 轻量操作反馈的全局提示，一次操作只提示一条，加载与结果用同一个 key 复用同一条提示。
---

# `Message`

> 返回目录：[index.md](../index.md)

## 用途

在页面顶部短暂浮出一次性操作结果，不打断当前流程，解决「刚做的操作是否成功」的即时反馈。视觉上是自动消失的小条，可带图标。

## 何时使用 / 何时不用

- 用：保存、提交、复制等操作的成败反馈。
- 用：需要 3 秒内自动消失、不阻断操作的提示。
- 不用：需要用户确认的破坏性操作，改用 `Popconfirm` 或 `Modal`。
- 不用：包含长文本或需用户处理的错误，改用 `Alert`。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                         | 默认值或注意事项          |
| ------------------- | ---------------------------------- | ------------------------- |
| `message.success()` | 成功提示，另有 error/warning/info  | 参数可为文案或配置对象    |
| 配置对象            | `{ content, duration, key, icon }` | 用 `message.open` 传入    |
| `duration`          | 自动关闭秒数                       | 默认 3 秒，0 表示不自动关 |
| `key`               | 同一 key 复用并更新提示            | 加载态转结果时使用        |
| `message.destroy()` | 关闭提示                           | 传 key 只关一条           |

## 使用规范

1. 优先通过 `App.useApp()` 获取实例，静态导入会丢失主题与语言配置。
2. 一次操作只提示一条，加载与结果用同一个 `key` 复用。
3. 失败提示要说明原因与下一步，不要只写「操作失败」。
4. 高频场景（批量逐条删除）要合并提示，避免刷屏。
5. `duration` 不要设为 0，除非有明确的关闭或跳转。
6. 文案走语言包 key，不要在业务代码里拼中文字符串。

## 反例

```ts
// 错误：加载与结果各弹一条，失败提示也没有有效信息
import { message } from 'ant-design-vue'
message.loading('保存中')
await api.save().catch(() => message.error('失败'))
```

## 示例

```ts
// 组件内：同一个 key 把加载态更新为结果
import { App } from 'ant-design-vue'

const { message } = App.useApp()

const save = async () => {
  const key = 'save'
  message.loading({ content: '保存中…', key, duration: 0 })
  try {
    await new Promise((r) => setTimeout(r, 500))
    message.success({ content: '保存成功', key })
  } catch {
    message.error({ content: '保存失败，请检查网络后重试', key, duration: 5 })
  }
}
```
