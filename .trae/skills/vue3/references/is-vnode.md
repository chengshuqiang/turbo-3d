---
skill: vue3
title: isVNode
category: 全局 API
names: [isVNode]
summary: 判断一个值是否为 VNode 对象，常用于校验插槽返回内容
---

# `isVNode`

> 返回目录：[index.md](../index.md)

## 用途

检测传入值是否为 Vue 虚拟节点，返回布尔结果并同时具备 TypeScript 类型守卫效果。
属于全局 API 中的渲染判断工具，主要用在渲染函数与插槽内容处理中做安全分支。

## 何时使用 / 何时不用

- 用：处理 `slots.default?.()` 返回值时判断每个元素是否为节点。
- 用：工具函数同时接受字符串、数字与 VNode 时做分流。
- 用：高阶组件中过滤注释节点与空值。
- 不用：判断是否为组件定义，应再检查 `isVNode(v) && typeof v.type === 'object'`。
- 不用：判断响应式代理或 DOM 元素，用 `isReactive` / `instanceof Node`。

## 签名与返回值

```ts
isVNode(value: unknown): value is VNode
```

返回 `true` 时类型被收窄为 `VNode`；`null`、普通对象、字符串一律返回 `false`。

| 参数 / 选项 | 类型                  | 说明与默认值                         |
| ----------- | --------------------- | ------------------------------------ |
| `value`     | `unknown`             | 任意待检测值，不会抛错               |
| 返回值      | `boolean`（类型守卫） | 为真时可用 `vnode.type`、`vnode.key` |
| 判断依据    | `__v_isVNode` 标记    | 手写的形似对象返回 `false`           |

## 使用规范

1. 插槽返回值可能是数组、`undefined` 或单节点，先判断数组再逐个检测。
2. 它只判断「是不是 vnode」，不判断节点类型，后续分支仍需检查 `vnode.type`。
3. 文本与数字在插槽中会被包装成文本节点，需过滤纯文本时先判断类型。
4. 不要用它做业务数据校验，业务对象永远不是 vnode。
5. 服务端与客户端行为一致，可在 SSR 渲染逻辑中放心使用。
6. 遍历插槽结果时给每个分支补 `key`，避免动态节点复用错乱。

## 反例

```ts
// 错误：把插槽返回值直接当数组遍历，单节点或 undefined 时抛错
const nodes = slots.default?.() as VNode[]
nodes.forEach((n) => n.type)
// 错误：用 isVNode 判断传入的是不是组件，普通标签也是 vnode
```

## 示例

```ts
import { defineComponent, isVNode, h } from 'vue'

export default defineComponent({
  name: 'SlotFilter',
  setup(_, { slots }) {
    return () => {
      const raw = slots.default?.() ?? []
      const list = Array.isArray(raw) ? raw : [raw]
      return list
        .filter((child) => child != null)
        .map((child, index) => {
          // 收窄后可安全读取 vnode 字段
          if (!isVNode(child)) return null
          return h('div', { class: 'cell', key: index }, [child])
        })
    }
  },
})
```
