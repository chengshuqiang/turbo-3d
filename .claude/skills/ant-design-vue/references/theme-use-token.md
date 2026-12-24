---
skill: ant-design-vue
title: theme.useToken()
category: 组合式 API / Hooks
names: [theme.useToken()]
summary: 在自研组件里读取当前设计变量，如 token.colorPrimary 与 borderRadius，替代硬编码颜色与圆角。
---

# `theme.useToken()`

> 返回目录：[index.md](../index.md)

## 用途

在组件内拿到当前主题下的完整 token 对象，解决自研组件无法跟随主题变化的问题。返回值中的 `token` 是响应式的，主题切换后自动更新。

## 何时使用 / 何时不用

- 用：自研组件需要与 antd 组件视觉一致（圆角、字号、边框色）。
- 用：需要在 JS 里计算颜色（如透明度、渐变）。
- 用：图表配色要跟随主题主色。
- 不用：只是样式微调，优先用 CSS 变量（如 `var(--ant-color-primary)`）。
- 不用：需要整体改色，直接在 `ConfigProvider` 的 `theme.token` 覆盖。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值              | 默认值或注意事项                 |
| -------------------------- | ----------------------- | -------------------------------- |
| `theme.useToken()`         | 返回含 `token` 的对象   | 需在 `ConfigProvider` 子树内调用 |
| `token.colorPrimary`       | 主色                    | 替代硬编码品牌色                 |
| `token.borderRadius`       | 圆角基准                | 派生 `borderRadiusLG` 等         |
| `token.colorTextSecondary` | 次要文字色              | 弱化信息使用                     |
| `token.colorBgContainer`   | 容器背景色              | 卡片、弹层背景                   |
| 返回值结构                 | 具体包含 `token` 等字段 | 其余字段以安装版本为准           |

## 使用规范

1. 在 `setup` 顶层调用 `const { token } = theme.useToken()`，不要在回调中调用。
2. 组件必须位于 `a-config-provider` 之内，否则拿到的是默认 token。
3. 模板中用 `:style="{ color: token.colorPrimary }"`，不要拼字符串类名。
4. 颜色计算（透明度、加深）基于 token 推导，不要写死十六进制。
5. 派生变量用 token 里的既有派生值，不要自己按固定比例计算。
6. 大量样式场景优先用 CSS 变量，`useToken` 适合需要 JS 值的场景。
7. 把 token 复制到模块级常量会失去响应性，主题切换后不更新。

## 反例

```ts
// 错误：把 token 存到模块级常量，主题切换后颜色不再更新
import { theme } from 'ant-design-vue'
const { token } = theme.useToken()
export const brand = token.value?.colorPrimary
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { theme } from 'ant-design-vue'

// token 是响应式的，主题切换后自动更新
const { token } = theme.useToken()
const styleVars = computed(() => ({
  color: token.value.colorPrimary,
  borderRadius: `${token.value.borderRadius}px`,
  background: token.value.colorBgContainer,
}))
</script>

<template>
  <div class="my-panel" :style="styleVars">自研面板</div>
</template>
```
