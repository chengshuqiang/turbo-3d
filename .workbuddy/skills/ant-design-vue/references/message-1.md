---
skill: ant-design-vue
title: message
category: 组合式 API / Hooks
names: [message, notification, Modal]
summary: 脱离组件树的静态调用方式，仅在 axios 拦截器等无上下文场景使用，样式不跟随主题与语言。
---

# `message` / `notification` / `Modal`

> 返回目录：[index.md](../index.md)

## 用途

以静态方法的形式在任意 JS 位置弹出提示或确认框，解决「没有组件实例也要提示」的问题，典型场景是请求拦截器与全局错误处理。它不参与组件渲染，因此拿不到上下文主题。

## 何时使用 / 何时不用

- 用：axios 拦截器里统一提示 401、500 等错误。
- 用：路由守卫、非组件模块中的极少数提示。
- 用：初始化阶段组件尚未挂载时的兜底提示。
- 不用：组件内部，改用 `App.useApp()` 获取实例以继承主题与语言。
- 不用：需要复杂表单的弹窗，改用组件式 `Modal` 或 `Drawer`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                          | 默认值或注意事项        |
| --------------------- | ----------------------------------- | ----------------------- |
| `message.success()`   | 静态提示方法，含 error/warning/info | 与组件实例方法签名一致  |
| `notification.open()` | 右上角通知                          | 适合带标题与描述的提示  |
| `Modal.confirm()`     | 确认框，返回实例                    | 不能用 `v-model` 控制   |
| `duration`            | 自动关闭时间                        | `notification` 默认更久 |
| `message.destroy()`   | 关闭全部提示                        | 传 key 关闭指定项       |
| `destroy()`           | 关闭确认框                          | 需要手动清理残留实例    |

## 使用规范

1. 静态方法与 `App.useApp()` 二选一，项目内统一，避免两套主题行为不一致。
2. 静态调用不受 `ConfigProvider` 主题影响，暗色模式下会出现白底提示，需评估接受度。
3. 静态调用的文案不走 `locale`，多语言项目要在调用处自行取语言包。
4. 在拦截器里提示前先判断环境，开发环境可静默，避免调试时刷屏。
5. 静态 `Modal.confirm` 不会随路由销毁，路由切换后需主动 `destroy()`。
6. 不要在组件 `onUnmounted` 后再调用，可能出现节点已移除的告警。
7. 静态方法的具体可用键随版本变化，以安装版本的类型定义为准。

## 反例

```ts
// 错误：暗色主题项目里用静态 message，提示样式与页面不一致且文案不跟随语言包
import { message } from 'ant-design-vue'
http.interceptors.response.use(null, (err) => {
  message.error('请求失败')
  return Promise.reject(err)
})
```

## 示例

```ts
// request.ts：无组件上下文时的兜底提示
import { message } from 'ant-design-vue'

http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err?.response?.status
    // 401 交给登录流程处理，其余在这里兜底
    if (status !== 401) {
      message.error(status ? `请求失败（${status}）` : '网络异常，请稍后重试')
    }
    return Promise.reject(err)
  },
)
```
