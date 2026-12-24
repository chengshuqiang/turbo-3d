---
skill: ant-design-vue
title: FloatButton
category: 通用 General
names: [FloatButton]
summary: 固定在右下角的全局快捷入口，如回到顶部与帮助，注意与底部内容区留出安全间距避免遮挡。
---

# `FloatButton`

> 返回目录：[index.md](../index.md)

## 用途

把全局性的快捷操作固定在视口角落，随时可触达，解决长页面中「回到顶部」「联系客服」等入口难以发现的问题。视觉上是浮在内容之上的圆形按钮，可组合成一组。

## 何时使用 / 何时不用

- 用：长列表页的回到顶部（`FloatButton.BackTop`）。
- 用：全局帮助、客服、反馈入口。
- 用：多个快捷操作聚合成一组，用 `FloatButton.Group`。
- 不用：页面内普通操作按钮，普通 `Button` 即可。
- 不用：移动端已有底部标签栏时慎用，容易与导航重叠。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值            | 默认值或注意事项    |
| ------------------ | --------------------- | ------------------- |
| `type`             | `default` / `primary` | 默认 `default`      |
| `shape`            | `circle` / `square`   | 默认 `circle`       |
| `icon`             | 图标组件              | 也可用 `#icon` 插槽 |
| `description`      | 图标下方文字          | 方形按钮更常用      |
| `tooltip`          | 悬浮提示文案          | 图标含义不清时必填  |
| `href`             | 跳转链接              | 与 `@click` 二选一  |
| `#default`         | 自定义内容            | 内容复杂时用        |

## 使用规范

1. 按需引入 `import { FloatButton } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 层级用主题的 `zIndexPopupBase` 衍生值，不要写超大 `z-index`，会盖住 `Modal`。
3. 右侧与底部留出安全间距（≥24px），并避开固定页脚与移动端底部导航。
4. 同一页面只保留一组浮动按钮，超过三个折叠进 `FloatButton.Group`。
5. 必须写 `tooltip` 或 `description`，纯图标无文字的表达对用户不友好。
6. 回到顶部组件要放在滚动容器内且滚动目标正确，局部滚动无效时自查容器。

## 反例

```vue
<!-- 错误：z-index 写死 999999，且没有提示文字 -->
<a-float-button :style="{ zIndex: 999999 }">
  <template #icon><question-outlined /></template>
</a-float-button>
```

## 示例

```vue
<script setup lang="ts">
import { FloatButton } from 'ant-design-vue'
import { CustomerServiceOutlined, QuestionCircleOutlined } from '@ant-design/icons-vue'
</script>

<template>
  <!-- 分组放在右下，tooltip 说明用途，避免遮挡页脚 -->
  <a-float-button-group shape="circle" :style="{ right: '32px', bottom: '64px' }">
    <a-float-button tooltip="联系客服">
      <template #icon><customer-service-outlined /></template>
    </a-float-button>
    <a-float-button tooltip="帮助文档">
      <template #icon><question-circle-outlined /></template>
    </a-float-button>
    <a-float-button-back-top visibility-height="400" />
  </a-float-button-group>
</template>
```
