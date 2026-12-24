---
skill: ant-design-vue
title: Radio
category: 数据录入 Data Entry
names: [Radio]
summary: 互斥单选，成组用 Radio.Group 配 v-model:value，按钮样式用 option-type="button"，组内值类型需统一。
---

# `Radio`

> 返回目录：[index.md](../index.md)

## 用途

在一组互斥选项中选一个，解决唯一性选择问题，且所有选项对用户可见。视觉上是圆形单选点，或分段按钮样式。

## 何时使用 / 何时不用

- 用：2~5 个互斥选项，如性别、状态筛选。
- 用：表格行内切换状态（配合按钮样式）。
- 不用：选项超过 6 个，改用 `Select` 节省空间。
- 不用：非互斥多选改用 `Checkbox`，开关语义用 `Switch`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                   | 默认值或注意事项                  |
| ------------------ | ---------------------------- | --------------------------------- |
| `value`            | 组选中值，配 `v-model:value` | 类型需与 `options` 一致           |
| `options`          | 组选项数组                   | 元素为字符串或 `{ label, value }` |
| `optionType`       | `default` / `button`         | 模板写 `option-type`              |
| `buttonStyle`      | `outline` / `solid`          | 仅按钮样式生效                    |
| `disabled`         | 布尔，禁用                   | 组上禁用作用于全部选项            |
| `@change`          | 选中变化                     | 值是 `event.target.value`         |

## 使用规范

1. 按需引入 `import { Radio } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 多个选项必须用 `Radio.Group` 包裹，散落的 `a-radio` 无法互斥。
3. 初始值类型要与选项一致，数字与字符串混用会导致选中态丢失。
4. 组内不要同时用 `options` 与手写 `a-radio`，容易产生重复项。
5. 按钮样式适合少量视图切换，超过 5 项改用 `Segmented`。
6. 必填字段在表单 `rules` 中校验，空字符串也需拦截。

## 反例

```vue
<!-- 错误：没有 Group 包裹，且初始值是数字、选项是字符串 -->
<script setup lang="ts">
const status = ref(1)
</script>

<template>
  <a-radio v-model:value="status" :value="1">启用</a-radio>
  <a-radio v-model:value="status" :value="0">禁用</a-radio>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Radio } from 'ant-design-vue'

// 值类型与选项保持一致
const status = ref<string>('on')
const options = [
  { label: '启用', value: 'on' },
  { label: '禁用', value: 'off' },
]
</script>

<template>
  <a-radio-group
    v-model:value="status"
    :options="options"
    option-type="button"
    button-style="solid"
  />
</template>
```
