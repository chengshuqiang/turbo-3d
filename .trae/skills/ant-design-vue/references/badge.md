---
skill: ant-design-vue
title: Badge
category: 数据展示 Data Display
names: [Badge]
summary: 在图标或头像上显示未读数，count 表达数量、status 表达状态点，0 值展示由 show-zero 控制。
---

# `Badge`

> 返回目录：[index.md](../index.md)

## 用途

在元素角上叠加数字或小圆点，提示待处理数量或状态，解决「需要醒目但不打断」的信息传达。视觉上是右上角角标或独立状态点。

## 何时使用 / 何时不用

- 用：消息入口未读数、购物车件数。
- 用：列表项前的小圆点表示运行或异常状态。
- 不用：纯分类标签，改用 `Tag`。
- 不用：页面级重要提示，改用 `Alert` 或 `notification`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值             | 默认值或注意事项     |
| ------------------ | ---------------------- | -------------------- |
| `count`            | 数字或自定义内容       | 为 `0` 时默认不展示  |
| `showZero`         | 布尔，`0` 也展示       | 模板写 `show-zero`   |
| `overflowCount`    | 数字上限，超出显示 `+` | 默认 `99`            |
| `dot`              | 布尔，只显示圆点       | 与 `count` 互斥      |
| `status` / `text`  | 状态点与右侧文字       | 独立状态模式使用     |
| `offset`           | `[x, y]` 角标偏移      | 与自定义图标配合调位 |
| `#default`         | 被包裹内容             | 角标相对它定位       |

## 使用规范

1. 按需引入 `import { Badge } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 包裹自定义图标时角标易偏，用 `:offset` 微调，不要用绝对定位硬压。
3. 未读数必须由响应式数据驱动，不要写死常量。
4. `show-zero` 要显式声明，否则 0 值场景的表现与产品预期不一致。
5. `dot` 与 `count` 不要同时使用，否则渲染出两个标记。
6. 角标对读屏不可见，需在入口链接的 `aria-label` 中补充未读数。

## 反例

```vue
<!-- 错误：同时用 count 与 dot，且未读数写死 -->
<a-badge :count="3" dot>
  <bell-outlined />
</a-badge>
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Badge } from 'ant-design-vue'
import { BellOutlined } from '@ant-design/icons-vue'

const unread = ref(0)
// 未读数由接口驱动，模板不要写死
onMounted(async () => {
  const res = await fetch('/api/notify/unread')
  unread.value = (await res.json()).count
})
</script>

<template>
  <a-space :size="24">
    <a-badge :count="unread" :overflow-count="99">
      <bell-outlined style="font-size: 20px" />
    </a-badge>
    <a-badge status="processing" text="运行中" />
  </a-space>
</template>
```
