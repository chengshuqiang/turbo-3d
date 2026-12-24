---
skill: ant-design-vue
title: Dropdown
category: 导航 Navigation
names: [Dropdown]
summary: 悬浮触发更多操作菜单，用 menu 传 items 配置，trigger 需显式声明，危险项用 danger 而非改颜色。
---

# `Dropdown`

> 返回目录：[index.md](../index.md)

## 用途

在有限空间收纳次要操作或视图切换，用户悬停或点击触发器后弹出菜单。视觉上是浮出的操作列表，可带图标与分组。

## 何时使用 / 何时不用

- 用：表格行尾的「更多」操作。
- 用：页头用户菜单、视图切换。
- 不用：只有一两个操作，直接放按钮更直接。
- 不用：需要输入内容的浮层，改用 `Popover` 或 `Drawer`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                        | 默认值或注意事项                |
| ------------------ | --------------------------------- | ------------------------------- |
| `menu`             | 菜单配置，含 `items` / `onClick`  | 推荐写法，替代旧 `overlay` 插槽 |
| `trigger`          | `hover` / `click` / `contextmenu` | 默认 `hover`，触屏用 `click`    |
| `placement`        | 弹出方向                          | 默认 `bottomLeft`               |
| `arrow`            | 布尔，显示箭头                    | 与 `placement` 配合             |
| `open`             | 受控展开，配 `v-model:open`       | 需与路由联动时使用              |
| `#default`         | 触发元素                          | 必须能接收事件                  |

## 使用规范

1. 按需引入 `import { Dropdown } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 菜单项统一走 `menu.items`，危险项用 `danger: true`，不要手写红色样式。
3. 移动端把 `trigger` 设为 `click`，`hover` 在触屏上不可达。
4. 点击回调里按 `key` 分发动作，不要在模板里写多个 `@click` 判断。
5. 触发元素必须是可聚焦元素，否则键盘用户无法打开菜单。
6. 菜单项较多时用 `type: 'group'` 或分隔线分组，控制可读性。

## 反例

```vue
<!-- 错误：只靠 hover 触发，触发元素是普通文本，键盘不可达 -->
<a-dropdown>
  <span>更多</span>
  <template #overlay><a-menu><a-menu-item>删除</a-menu-item></a-menu></template>
</a-dropdown>
```

## 示例

```vue
<script setup lang="ts">
import { Dropdown, message } from 'ant-design-vue'

// 菜单项统一配置，危险项用 danger 标记
const menu = {
  items: [
    { key: 'edit', label: '编辑' },
    { key: 'copy', label: '复制' },
    { type: 'divider' },
    { key: 'del', label: '删除', danger: true },
  ],
  onClick: ({ key }: { key: string }) => message.info(`点击 ${key}`),
}
</script>

<template>
  <a-dropdown :menu="menu" trigger="click">
    <a-button>更多操作</a-button>
  </a-dropdown>
</template>
```
