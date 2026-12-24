---
skill: ant-design-vue
title: Popover
category: 数据展示 Data Display
names: [Popover]
summary: 富内容浮层用 content 配 title 插槽，trigger 与 placement 显式声明，内部不放复杂表单与滚动长文。
---

# `Popover`

> 返回目录：[index.md](../index.md)

## 用途

在元素旁浮出比 Tooltip 更丰富的内容（说明、快捷操作、简要详情），解决页面空间不足的问题。视觉上是带箭头的小卡片浮层。

## 何时使用 / 何时不用

- 用：字段旁的规则说明、帮助文案。
- 用：头像悬停展示简要信息与快捷操作。
- 不用：纯短文本提示，改用 `Tooltip` 更轻。
- 不用：需要在浮层里填表或长时间停留，改用 `Drawer` 或 `Modal`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                  | 默认值或注意事项               |
| ------------------ | --------------------------- | ------------------------------ |
| `content`          | 浮层正文                    | 也可用 `#content` 插槽         |
| `title`            | 浮层标题                    | 也可用 `#title` 插槽           |
| `trigger`          | `hover` / `focus` / `click` | 默认 `hover`，含按钮用 `click` |
| `placement`        | 弹出方向                    | 默认 `top`                     |
| `open`             | 受控展开，配 `v-model:open` | 内部按钮点击后手动关闭         |
| `#default`         | 触发元素                    | 必须能接收事件                 |

## 使用规范

1. 按需引入 `import { Popover } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 浮层内有可点击按钮时把 `trigger` 设为 `click`，`hover` 会让用户来不及点击。
3. 内容宽度要显式限制（如 `max-width: 320px`），否则长文会横向铺满。
4. 浮层里不要放需要滚动的长列表，用户无法稳定操作。
5. 受控 `open` 时注意点击外部关闭逻辑，内部按钮点击后手动关闭。
6. 触发元素需可聚焦，保证键盘用户能通过 `focus` 打开浮层。

## 反例

```vue
<!-- 错误：hover 触发里放按钮，内容也没有宽度限制 -->
<a-popover trigger="hover" content="很长的说明文字没有任何宽度约束，浮层会横向铺满屏幕并遮挡内容">
  <a-button>详情</a-button>
</a-popover>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Popover } from 'ant-design-vue'

const open = ref(false)
const user = { name: '张三', dept: '研发部' }
</script>

<template>
  <!-- 含操作按钮：用 click 触发并受控，内容限制宽度 -->
  <a-popover v-model:open="open" trigger="click" placement="bottomLeft">
    <template #title>{{ user.name }}</template>
    <template #content>
      <div style="max-width: 260px">
        <div>{{ user.dept }}</div>
        <a-button size="small" type="link" @click="open = false">发消息</a-button>
      </div>
    </template>
    <a-avatar :alt="user.name">{{ user.name.slice(0, 1) }}</a-avatar>
  </a-popover>
</template>
```
