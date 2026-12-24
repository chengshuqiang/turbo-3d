---
skill: vue3
title: Fragment / Text / Comment / Static
category: 全局 API
names: [Fragment, Text, Comment, Static]
summary: 渲染函数里的特殊 vnode 类型符号，Fragment 用于多根节点，其余三种业务几乎不用
---

# `Fragment` / `Text` / `Comment` / `Static`

> 返回目录：[index.md](../index.md)

## 用途

这四个是 vnode 的 `type` 占位符号，让渲染函数能表达「不是元素也不是组件」的节点：

- `Fragment`：多根节点的容器，模板里 `<template v-for>` 或写多个根节点时编译器自动使用。
- `Text`：纯文本节点，等价于 `createTextVNode` 生成的节点。
- `Comment`：注释节点，`v-if` 为假时模板会渲染注释占位。
- `Static`：编译器静态提升用的标记，业务代码不要手动使用。

## 何时使用 / 何时不用

- 用：渲染函数需要返回多个根节点时用 `Fragment`。
- 用：库代码判断 vnode 类型（`vnode.type === Fragment`）做特殊处理。
- 不用：普通文本直接在 children 里传字符串即可，不必手动构造 `Text`。
- 不用：条件渲染用 `v-if` 或三元表达式，不需要手动造 `Comment`。
- 不用：手动使用 `Static`，它属于编译器产物，手写没有收益且不稳定。

## 签名与返回值

```ts
h(Fragment, null, children): VNode
```

| 符号       | 说明                              | 注意事项                                  |
| ---------- | --------------------------------- | ----------------------------------------- |
| `Fragment` | 虚拟容器，不产生真实 DOM 包裹元素 | 多根节点时用它，不要额外包 `div` 破坏布局 |
| `Text`     | 文本节点类型符号                  | 正常场景直接传字符串                      |
| `Comment`  | 注释节点类型符号                  | 占位用途，不可见但存在于 DOM              |
| `Static`   | 静态提升标记                      | 业务禁止使用                              |

这几个符号本身不可渲染，必须作为 `createVNode` / `h` 的第一个参数使用。

## 使用规范

1. `Fragment` 的 children 必须是数组，且每个子节点都要有唯一 `key`（列表场景），否则 diff 会错位。
2. 用 `Fragment` 渲染多根节点时，透传属性（`class`、`style`）不会自动落到某个根元素上，需要自己指定落点。
3. 判断 vnode 类型用 `isVNode` + `vnode.type === Fragment`，不要用 `typeof vnode.type === 'string'` 反推。
4. `Text` 与 `Comment` 只在编写渲染器扩展、调试工具时用到，业务代码里手写会让可读性变差。
5. 不要为了「少一层 div」滥用 `Fragment`：需要挂 class 或事件时必须有真实元素承载。
6. 手写渲染函数返回数组时，Vue 会自动包 `Fragment`，无需显式构造；只有需要设置 `key` 或做类型判断时才显式用符号。

## 反例

```ts
// 错误：Fragment 的 children 不是数组，渲染结果不可预期
h(Fragment, null, h('span', null, 'A'))

// 错误：多根节点没有 key，列表更新时节点被错误复用
h(
  Fragment,
  null,
  rows.map((row) => h('span', null, row.no)),
)
```

## 示例

```ts
import { Fragment, h, isVNode } from 'vue'

// 多根节点，每个子节点带 key，避免 diff 错位
function renderRow(cells: string[]) {
  return h(
    Fragment,
    null,
    cells.map((text) => h('span', { key: text }, text)),
  )
}

// 库代码里判断片段节点，做递归渲染或属性收集
function isFragmentNode(node: unknown) {
  return isVNode(node) && node.type === Fragment
}
```
