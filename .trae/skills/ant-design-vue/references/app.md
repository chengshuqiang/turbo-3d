---
skill: ant-design-vue
title: App
category: 通用 General
names: [App]
summary: 在 ConfigProvider 内包一层 App，为 App.useApp() 提供带主题与语言的 message、modal、notification 上下文。
---

# `App`

> 返回目录：[index.md](../index.md)

## 用途

为组件树提供全局能力上下文，让编程式提示（message / notification / modal）继承当前主题、token 与语言包。默认渲染一个包裹元素，可通过 `component` 关闭额外节点。

## 何时使用 / 何时不用

- 用：项目使用自定义主题（暗色、紧凑）且需要提示框样式同步。
- 用：需要多语言，提示文案与按钮文字随 locale 切换。
- 用：多个子应用或微前端需要各自的提示上下文。
- 不用：只做静态展示、完全不调用 message / modal，可不加，减少一层 DOM。
- 不用：仅需要全局下拉容器定位，改用 `ConfigProvider` 的 `getPopupContainer`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                          | 默认值或注意事项                     |
| ------------------ | ----------------------------------- | ------------------------------------ |
| `message`          | 配置 message 的全局参数             | 如最大显示数量，具体键以安装版本为准 |
| `notification`     | 配置 notification 的全局参数        | 同上                                 |
| `component`        | 包裹元素，传 `false` 不渲染额外节点 | 默认渲染 `div`                       |
| `#default`         | 应用内容插槽                        | 必须包住全部业务组件                 |
| `App.useApp()`     | 子组件消费上下文                    | 不在 `App` 内调用会得到空实现        |

## 使用规范

1. 位置固定在 `<a-config-provider>` 之内、路由视图之外，保证上下文全局可见。
2. 全站只包一层 `App`，重复包裹会导致提示重复弹出。
3. `component` 设为 `false` 时要注意：
   - 提示节点仍会挂载到 body，层级由 `z-index` 决定。
   - 父级若有 `transform`，浮层定位可能偏移，需检查 `getPopupContainer`。
4. 使用 `App.useApp()` 后不要再从 `ant-design-vue` 静态导入 `message`，否则主题丢失。
5. 提示文本走语言包，配合 `ConfigProvider` 的 `locale` 一起切换。
6. 单元测试中需包裹 `App` 或直接 mock 实例，避免测试环境无上下文。

## 反例

```vue
<!-- 错误：App 放在了 ConfigProvider 外面，主题配置拿不到 -->
<a-app>
  <a-config-provider :theme="{ algorithm: theme.darkAlgorithm }">
    <router-view />
  </a-config-provider>
</a-app>
```

## 示例

```vue
<script setup lang="ts">
import { ConfigProvider, App, theme } from 'ant-design-vue'
</script>

<template>
  <!-- 顺序：ConfigProvider 在外，App 在内 -->
  <a-config-provider :theme="{ algorithm: theme.darkAlgorithm }">
    <a-app>
      <router-view />
    </a-app>
  </a-config-provider>
</template>
```
