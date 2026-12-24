---
skill: vue3
title: v-slot
category: 内置指令
names: [v-slot]
summary: 声明具名或作用域插槽内容，简写为 #，可解构插槽参数
---

# `v-slot`

> 返回目录：[index.md](../index.md)

## 用途

在父级模板中声明传给子组件的插槽内容，并接收子组件暴露的作用域参数。
属于内置指令，简写为 `#`，只能用在 `<template>` 或组件标签上。

## 何时使用 / 何时不用

- 用：向子组件的具名插槽填充内容。
- 用：需要接收子组件传递的作用域数据（行数据、状态）。
- 用：插槽名在运行时决定，使用 `#[name]`。
- 不用：默认插槽且不需要参数时，直接写子元素即可。
- 不用：需要判断插槽是否存在，用 `useSlots()`。

## 签名与返回值

```vue
<template #header="{ title }">标题：{{ title }}</template>
<template #default="slotProps">{{ slotProps.item.name }}</template>
<template #[dynamicName]="props">动态插槽</template>
```

无返回值；`props` 是子组件通过 `<slot :item="item">` 传出的对象。

| 参数 / 选项 | 类型                    | 说明与默认值         |
| ----------- | ----------------------- | -------------------- |
| 插槽名      | `string`                | 省略时对应 `default` |
| 作用域参数  | `object`                | 可解构，也可整体接收 |
| 动态名      | `#[expr]`               | 运行时决定插槽名     |
| 位置限制    | `<template>` 或组件标签 | 原生元素上不能使用   |

## 使用规范

1. 语法 `#name` 中不能有空格，`# name` 是无效写法。
2. 一个 `<template>` 只能对应一个插槽名，多个插槽写多个 `<template>`。
3. 作用域参数只读，需要变更时通过事件回传子组件。
4. 解构时给默认值（如 `{ item = {} }`），避免子组件漏传导致运行期报错。
5. 默认插槽简写 `v-slot` 只能用在组件标签上，与具名插槽混用时写完整形式。
6. 插槽内容在父级作用域编译，无法直接访问子组件内部状态。

## 反例

```vue
<!-- 错误：# 与名字之间有空格 -->
<template # header>标题</template>
<!-- 错误：在同一 template 上声明两个插槽名 -->
<template #header #footer>内容</template>
```

## 示例

```vue
<script setup lang="ts">
interface Row {
  id: string
  name: string
}
defineProps<{ rows: Row[] }>()
const slotName = 'actions'
</script>

<template>
  <DataTable :rows="rows">
    <!-- 具名插槽 + 解构作用域参数，并给默认值兜底 -->
    <template #header="{ title = '列表' }"
      ><h3>{{ title }}</h3></template
    >

    <!-- 默认插槽接收行数据 -->
    <template #default="{ item }"
      ><span>{{ item.name }}</span></template
    >

    <!-- 动态插槽名 -->
    <template #[slotName]="{ item }">
      <button type="button" @click="remove(item.id)">删除</button>
    </template>
  </DataTable>
</template>
```
