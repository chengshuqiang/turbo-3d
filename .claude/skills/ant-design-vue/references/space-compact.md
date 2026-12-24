---
skill: ant-design-vue
title: Space.Compact
category: 布局 Layout
names: [Space.Compact]
summary: 让输入框与按钮紧贴拼接（搜索框加按钮），用于紧凑组合控件，不要再给内部元素写间距样式。
---

# `Space.Compact`

> 返回目录：[index.md](../index.md)

## 用途

把多个控件在视觉上拼成一个整体（边框共享、圆角收拢），解决输入框加按钮时中间出现缝隙与重复圆角的问题。视觉上是连体的输入组。

## 何时使用 / 何时不用

- 用：搜索框 + 搜索按钮。
- 用：输入框 + 单位下拉（如金额 + 币种）。
- 用：日期范围 + 快捷筛选按钮。
- 不用：只是需要间距，改用 `Space`。
- 不用：多个独立按钮并排，普通 `Space` 或 `Flex` 即可。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                   | 默认值或注意事项      |
| ------------------ | ---------------------------- | --------------------- |
| `block`            | 布尔，撑满父容器宽度         | 表单内常开启          |
| `direction`        | `horizontal` / `vertical`    | 纵向拼接用 `vertical` |
| `size`             | `small` / `middle` / `large` | 需与内部控件尺寸一致  |
| `#default`         | 参与拼接的控件               | 建议全为表单类控件    |

## 使用规范

1. 按需引入 `import { Space } from 'ant-design-vue'` 后使用 `Space.Compact`，或全量注册，二选一。
2. 内部控件不要再写 `margin` 或自定义圆角，否则拼接缝隙重现。
3. `size` 必须与内部控件的 `size` 一致，混合尺寸会出现高度不齐。
4. `block` 开启后宽度由父容器决定，父级需有明确宽度，否则塌陷。
5. 输入类控件与按钮混排时，按钮放最后，保证视觉上主操作在右侧。
6. 表单校验错误提示归属到输入框所在的 `a-form-item`，不要把整组包进多个 item。
7. 拼接组内不要混入非表单控件（如图片、纯文本），对齐会错乱。

## 反例

```vue
<!-- 错误：内部按钮又写了尺寸与间距，拼接效果被破坏 -->
<a-space-compact block>
  <a-input v-model:value="kw" />
  <a-button type="primary" style="margin-left: 8px" size="large">搜索</a-button>
</a-space-compact>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Space, Input, Button } from 'ant-design-vue'

const kw = ref('')
const search = () => console.log('搜索', kw.value)
</script>

<template>
  <!-- 尺寸统一，内部不写间距，整体撑满 -->
  <a-space-compact block>
    <a-input v-model:value="kw" placeholder="搜索订单号" allow-clear @press-enter="search" />
    <a-button type="primary" @click="search">搜索</a-button>
  </a-space-compact>
</template>
```
