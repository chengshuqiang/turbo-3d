---
skill: element-plus
title: Link
category: 基础 / 布局 / 配置
names: [Link]
summary: 文本链接样式，用于跳转与文案内嵌链接，业务动作仍应使用 Button
---

# `Link`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

给文字套上链接的视觉样式（颜色、下划线、hover 反馈），并通过 `href` 跳转站内或站外地址。与 `Button` 的区别在于：它表达「去另一个地方」，而不是「执行一个动作」。

## 何时使用 / 何时不用

- 用：正文中内嵌的跳转链接、帮助文档链接。
- 用：表格里「查看详情」这类跳转动作。
- 用：危险链接（如「注销账号」页面入口）用 `type="danger"`。
- 不用：触发删除、提交等动作，用 `Button`。
- 不用：站内路由跳转且需要保留路由能力时，用 `<router-link>` 包 `Link` 或直接用 `router-link`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                            | 默认值或注意事项                                                    |
| ------------------ | ----------------------------------------------------- | ------------------------------------------------------------------- |
| `href`             | 链接地址                                              | 站外链接必须配 `target="_blank"`                                    |
| `target`           | `_blank` / `_self`                                    | 站外建议 `_blank` 并补 `rel="noopener"`                             |
| `type`             | `primary` / `success` / `warning` / `danger` / `info` | 默认 `primary`                                                      |
| `underline`        | 下划线显示策略                                        | 取值随版本有差异（布尔或 `always`/`hover`/`never`），以安装版本为准 |
| `disabled`         | 禁用                                                  | 禁用后不跳转，需保证视觉可辨                                        |
| `icon`             | 图标组件                                              | 图标位随 `#icon` 插槽可自定义                                       |
| `@click`           | 点击事件                                              | 可阻止默认跳转做前置校验                                            |

## 使用规范

1. 跳转用 `Link`、动作（删除 / 提交）用 `Button`，两者语义不能混用。
2. 站外链接必须 `target="_blank"` 并加 `rel="noopener noreferrer"`，防止被打开页反向控制原页面。
3. 链接文案要能独立表意（「查看订单详情」），不要只写「点击这里」。
4. `disabled` 的链接要同时移除 `href`，否则仍可被键盘触发跳转。
5. 正文内嵌链接需保留下划线或颜色差异，仅靠 hover 变化对色弱用户不可辨。
6. 需要鉴权跳转时在 `@click` 里先 `preventDefault` 再判断权限，避免未授权跳转。

## 反例

```vue
<!-- 错误：站外链接没加 target 与 rel；文案无意义 -->
<el-link href="https://example.com">点击这里</el-link>
```

## 示例

```vue
<script setup lang="ts">
import { ElMessage } from 'element-plus'

function onJump(event: MouseEvent) {
  event.preventDefault() // 先拦截，鉴权通过再跳
  const ok = true // 真实项目：权限判断
  if (!ok) return ElMessage.warning('无访问权限')
  window.open('/docs/guide', '_blank', 'noopener')
}
</script>

<template>
  <!-- 站内跳转 -->
  <el-link type="primary" href="/docs/guide" target="_blank" rel="noopener noreferrer"
    >查看使用文档</el-link
  >

  <!-- 需要前置校验的跳转 -->
  <el-link type="primary" @click="onJump">进入控制台</el-link>

  <!-- 危险语义 -->
  <el-link type="danger">注销账号</el-link>
</template>
```
