---
skill: ant-design-vue
title: Button
category: 通用 General
names: [Button]
summary: 触发即时操作的基础按钮，用 type 表达层级、loading 表达异步、danger 表达危险，禁止手写颜色。
---

# `Button`

> 返回目录：[index.md](../index.md)

## 用途

承载「点击即执行」的动作入口，通过 `type` / `danger` / `size` 表达操作层级，通过 `loading` / `disabled` 表达不可用状态。视觉上是带圆角、可含图标与文字的按钮，是页面里唯一需要用户主动触发的控件。

## 何时使用 / 何时不用

- 用：表单提交、弹窗确认、工具栏主次操作等需要明确动作出口的位置。
- 用：异步请求发起后需要在原地反馈「进行中」，绑定 `:loading`。
- 用：需要跳转外链但保留按钮样式，使用 `href`。
- 不用：页面级跳转导航，用 `router-link` 或 `Typography.Link` 保留链接语义。
- 不用：纯图标工具栏，改用 `FloatButton`，或图标按钮 + `Tooltip` 并补 `aria-label`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                         | 默认值或注意事项                             |
| ------------------ | -------------------------------------------------- | -------------------------------------------- |
| `type`             | `primary` / `default` / `dashed` / `text` / `link` | 默认 `default`，一屏只保留一个 `primary`     |
| `danger`           | 布尔，危险操作变体                                 | 与 `type` 组合使用，不要手改背景色           |
| `loading`          | 布尔，显示加载并阻止重复点击                       | 异步操作必须绑定并在 `finally` 复位          |
| `htmlType`         | `button` / `submit` / `reset`                      | 模板写 `html-type`，表单提交用 `submit`      |
| `size`             | `large` / `middle` / `small`                       | 默认 `middle`，表格行内用 `small`            |
| `@click`           | 点击事件                                           | 与 `html-type="submit"` 二选一，避免重复提交 |

## 使用规范

1. 按需引入 `import { Button } from 'ant-design-vue'` 或入口全量注册，二选一，不要混用。
2. 主操作只出现一次 `type="primary"`，其余用 `default` / `text`，避免视觉竞争。
3. 异步按钮必须写 `:loading="submitting"`，请求结束在 `finally` 里复位，防止重复提交。
4. 表单内提交按钮写 `html-type="submit"`，由 `a-form` 的 `@finish` 统一处理，不要再绑 `@click`。
5. 危险操作用 `danger`，不要用 `style` 覆盖红色，暗色主题下会失效。
6. 纯图标按钮必须带 `aria-label` 或外层 `Tooltip`，否则读屏无法识别。

## 反例

```vue
<!-- 错误：手写颜色覆盖主题，且异步无 loading -->
<a-button style="background: #f00; color: #fff" @click="remove">删除</a-button>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from 'ant-design-vue'

const submitting = ref(false)

// 提交期间禁用重复点击，结束后务必复位
const submit = async () => {
  submitting.value = true
  try {
    await new Promise((r) => setTimeout(r, 800))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-space>
    <a-button type="primary" :loading="submitting" @click="submit">保存</a-button>
    <a-button danger>删除</a-button>
  </a-space>
</template>
```
