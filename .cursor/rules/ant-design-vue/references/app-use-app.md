---
skill: ant-design-vue
title: App.useApp()
category: 组合式 API / Hooks
names: [App.useApp()]
summary: 从组件上下文取 message、modal、notification 实例，自动继承主题与语言，替代静态方法调用。
---

# `App.useApp()`

> 返回目录：[index.md](../index.md)

## 用途

在组件内拿到与当前 `ConfigProvider` 上下文一致的 `message` / `notification` / `modal` 实例，解决静态调用丢失主题与语言的问题。返回对象，不渲染内容。

## 何时使用 / 何时不用

- 用：业务组件需要弹提示或确认框，且项目使用暗色或自定义主题。
- 用：需要在 `<script setup>` 中以编程方式调起 `modal.confirm`。
- 不用：应用未包 `<a-app>`，此时拿不到上下文。
- 不用：axios 拦截器等脱离组件树的模块，只能用静态导入。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                              | 默认值或注意事项          |
| --------------------- | --------------------------------------- | ------------------------- |
| `App.useApp()`        | 返回 `{ message, notification, modal }` | 必须在 `a-app` 子树内调用 |
| `message.success()`   | 参数同静态 message                      | 返回可 `destroy` 的句柄   |
| `modal.confirm()`     | 参数同静态 Modal.confirm                | 受主题与 locale 影响      |
| `notification.open()` | 参数同静态 notification                 | 适合带描述的提示          |
| 调用位置              | 只能在 `setup` 顶层                     | 不要放进异步回调初始化    |

## 使用规范

1. 入口需用 `<a-config-provider>` 包裹 `<a-app>`，业务组件才能取到上下文。
2. 在 `setup` 顶层调用 `const { message } = App.useApp()`，不要放进 `onMounted`。
3. 同一项目只选一种提示方式：`App.useApp()` 或静态 `message`，禁止混用。
4. `modal.confirm` 的 `onOk` 返回 Promise 才会自动展示确认按钮 loading。
5. 提示文案统一走语言包 key，不要直接写死中文。
6. 单元测试需 mock 返回值，避免依赖真实上下文。

## 反例

```vue
<script setup lang="ts">
// 错误：应用中未包裹 <a-app>，实例为空且主题不生效
import { App } from 'ant-design-vue'
const { message } = App.useApp()
message.success('保存成功')
</script>
```

## 示例

```vue
<script setup lang="ts">
import { App } from 'ant-design-vue'

// setup 顶层获取上下文实例
const { message, modal } = App.useApp()

// onOk 返回 Promise 时自动展示确认按钮 loading
const remove = () =>
  modal.confirm({
    title: '确认删除该记录？',
    okType: 'danger',
    onOk: async () => {
      await new Promise((r) => setTimeout(r, 400))
      message.success('已删除')
    },
  })
</script>

<template>
  <a-button danger @click="remove">删除</a-button>
</template>
```
