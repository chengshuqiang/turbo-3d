---
skill: vue3
title: cloneVNode
category: 全局 API
names: [cloneVNode]
summary: 浅拷贝 vnode 并合并额外属性，用于不破坏原节点的属性追加
---

# `cloneVNode`

> 返回目录：[index.md](../index.md)

## 用途

复制已有 vnode，并把额外属性合并进去，得到一个新的 vnode 对象。
属于全局 API 中的渲染辅助函数，主要用于渲染函数、高阶组件与插槽内容改写。

## 何时使用 / 何时不用

- 用：包装第三方组件时给插槽里的 vnode 追加 `class`、`onClick`。
- 用：高阶组件需要为目标 vnode 强制注入 `ref` 或 `aria-*` 属性。
- 用：在不修改原对象的前提下派生出新节点。
- 不用：只是要渲染新节点，直接用 `h` 创建更清晰。
- 不用：想修改 `vnode.props`，vnode 是只读快照，改它不生效。

## 签名与返回值

```ts
cloneVNode(vnode: VNode, extraProps?: Record<string, any> | null, mergeRef?: boolean): VNode
```

返回新的 vnode 对象，原 vnode 不变；`class` 与 `style` 会与原值合并。

| 参数 / 选项  | 类型                          | 说明与默认值                                          |
| ------------ | ----------------------------- | ----------------------------------------------------- |
| `vnode`      | `VNode`                       | 被克隆的源节点，不会被修改                            |
| `extraProps` | `Record<string, any> \| null` | 追加或覆盖的属性，默认不追加                          |
| `mergeRef`   | `boolean`                     | 3.4+ 为 `true` 时新旧 `ref` 都保留，默认 `false` 覆盖 |

## 使用规范

1. vnode 不可变，任何属性追加都必须克隆，禁止直接赋值 `vnode.props.xxx`。
2. 克隆出的节点要重新插入渲染树，仅持有对象不会产生任何 DOM 变化。
3. `mergeRef` 在低版本不存在，需要同时保留新旧 ref 时先确认版本。
4. 列表场景必须保证 `key` 唯一，克隆时覆盖 `key` 可能引发复用错乱。
5. `onClick` 这类事件属性会被新值覆盖，需要叠加时自己包一层调用两个回调。
6. 不要跨多次渲染复用缓存的 vnode，组件更新后旧 vnode 状态已过期。
7. SSR 下追加的属性需保证两端一致，否则触发 hydration 警告。

## 反例

```ts
// 错误：直接改原 vnode 的 props，渲染结果不会带上新属性
function withClass(vnode: VNode) {
  vnode.props = { class: 'wrapped' }
  return vnode
}
// 错误：克隆后没有返回新节点，调用方仍在渲染原 vnode
cloneVNode(vnode, { class: 'wrapped' })
```

## 示例

```ts
import { cloneVNode, defineComponent, type VNode } from 'vue'

export default defineComponent({
  name: 'TrackWrapper',
  setup(_, { slots }) {
    return () => {
      const nodes = slots.default?.() ?? []
      return nodes.map((node: VNode) =>
        // mergeRef 为 true：保留子节点自身的 ref
        cloneVNode(node, { class: 'track-item', onClick: () => track(node.type) }, true),
      )
    }
  },
})
```
