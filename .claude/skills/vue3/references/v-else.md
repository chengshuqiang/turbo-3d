---
skill: vue3
title: v-else
category: 内置指令
names: [v-else]
summary: 条件渲染的兜底分支，必须紧跟在 v-if 或 v-else-if 之后
---

# `v-else`

> 返回目录：[index.md](../index.md)

## 用途

为 `v-if` 链提供兜底分支，当前面所有条件都不成立时渲染该内容。
属于内置指令，不能独立存在，必须紧邻前一个条件分支元素。

## 何时使用 / 何时不用

- 用：列表为空时展示占位内容。
- 用：开关关闭时展示的替代内容。
- 用：条件渲染需要明确的「其他情况」出口。
- 不用：什么都不需要渲染时，省略 `v-else` 即可。
- 不用：想保留 DOM 只是隐藏，用 `v-show`。

## 签名与返回值

```vue
<div v-if="items.length">列表</div>
<div v-else>暂无数据</div>
```

无参数、无返回值；前面的条件全为假时生效。

| 参数 / 选项 | 类型           | 说明与默认值             |
| ----------- | -------------- | ------------------------ |
| 参数        | 无             | 不接受表达式             |
| 位置要求    | 紧邻前一个分支 | 中间不能插入其他元素     |
| 每个链限制  | 最多一个       | 多个 `v-else` 会编译报错 |

## 使用规范

1. 必须紧跟 `v-if` / `v-else-if`，中间插入其他元素会编译报错。
2. 与其他分支加不同 `key`，避免节点复用导致表单状态或动画残留。
3. 兜底内容要有意义，展示「暂无数据」比留白更利于用户理解。
4. 分支结构差异大时优先拆组件，模板里过长的 if-else 结构难以维护。
5. 与 `v-for` 不要写在同一元素上，`v-if` 优先级更高容易误判。
6. 需要切换动画时把 `v-if` / `v-else` 包在 `Transition` 内并给不同 `key`。

## 反例

```vue
<!-- 错误：v-else 与前一个分支之间插入了元素 -->
<div v-if="ok">A</div>
<hr />
<div v-else>B</div>

<!-- 错误：同一链上出现两个 v-else -->
<div v-if="a">A</div>
<div v-else>B</div>
<div v-else>C</div>
```

## 示例

```vue
<script setup lang="ts">
interface Row {
  id: string
  name: string
}
defineProps<{ rows: Row[]; loading: boolean }>()
</script>

<template>
  <ul v-if="props.rows.length" key="list">
    <li v-for="row in props.rows" :key="row.id">{{ row.name }}</li>
  </ul>
  <p v-else-if="props.loading" key="loading">加载中…</p>
  <!-- 兜底分支给出明确出口，避免页面留白 -->
  <p v-else key="empty">暂无数据</p>
</template>
```
