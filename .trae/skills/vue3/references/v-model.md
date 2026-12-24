---
skill: vue3
title: v-model
category: 内置指令
names: [v-model]
summary: 表单双向绑定，可用 lazy、number、trim 修饰符控制同步行为
---

# `v-model`

> 返回目录：[index.md](../index.md)

## 用途

在表单控件与状态之间建立双向绑定，输入变化写回状态，状态变化更新视图。
属于内置指令，本质是 `:value` 加事件监听的语法糖，组件上是 `modelValue` 加 `update` 事件。

## 何时使用 / 何时不用

- 用：`input`、`textarea`、`select`、复选框、单选框等原生控件。
- 用：自定义表单组件对外暴露 `v-model`。
- 用：需要多个命名绑定 `v-model:visible`。
- 不用：需要精确控制输入时机与格式化，改用 `:value` + `@input`。
- 不用：只是展示数据，用插值或 `v-text`。

## 签名与返回值

```vue
<input v-model="text" />
<input v-model.trim.number="age" />
<Child v-model:visible="open" />
```

无返回值；原生元素默认监听 `input`（`select` 为 `change`），`.lazy` 改为监听 `change`。

| 参数 / 选项 | 类型                               | 说明与默认值                     |
| ----------- | ---------------------------------- | -------------------------------- |
| 绑定值      | 任意                               | 复选框可绑定数组，单选绑定单值   |
| `.lazy`     | 修饰符                             | 改为 `change` 事件同步           |
| `.number`   | 修饰符                             | 自动转数字，转换失败保留原字符串 |
| `.trim`     | 修饰符                             | 自动去除首尾空格                 |
| 组件绑定    | `modelValue` + `update:modelValue` | 子组件用 `defineModel` 实现      |

## 使用规范

1. 绑定目标必须可写，`v-model="props.value"` 会因 props 只读而告警且不生效。
2. `.number` 只做类型转换，不阻止输入非数字字符，需要限制格式请手写校验。
3. 复选框绑定数组时必须显式设置 `value`，否则提交的是布尔值。
4. 自定义组件用 `defineModel`，不要手写 props 与 emit 造成重复声明。
5. 需要格式化显示（金额、日期）时改用 `:value` + 事件，不要硬套 `v-model`。
6. SSR 中初始值两端必须一致，避免激活后出现值跳变。

## 反例

```vue
<!-- 错误：直接绑定 props，props 只读会告警且不生效 -->
<input v-model="props.keyword" />
<!-- 错误：以为 .number 会阻止输入非数字字符 -->
<input v-model.number="amount" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const keyword = ref('')
const tags = ref<string[]>([])
const visible = ref(false)
</script>

<template>
  <!-- 文本：按语义加 trim -->
  <input v-model.trim="keyword" placeholder="关键词" />

  <!-- 复选框绑定数组，必须给 value -->
  <label><input v-model="tags" type="checkbox" value="vue" /> Vue</label>
  <label><input v-model="tags" type="checkbox" value="ts" /> TS</label>

  <!-- 自定义组件：子组件用 defineModel 声明 -->
  <UserPicker v-model="keyword" v-model:visible="visible" />
</template>
```
