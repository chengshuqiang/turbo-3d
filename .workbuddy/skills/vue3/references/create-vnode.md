---
skill: vue3
title: createVNode
category: 全局 API
names: [createVNode]
summary: 底层创建虚拟节点，需要精确控制 props 与插槽结构时替代 h
---

# `createVNode`

> 返回目录：[index.md](../index.md)

## 用途

直接构造虚拟节点对象（vnode），是 `h` 的底层实现。`h` 会帮你归一化 children、合并 class/style，而 `createVNode` 保持最小加工：props 原样传入，插槽必须自己写成 `{ default: () => [...] }` 这样的对象。用于需要精确控制 vnode 形状的库代码、指令内部、以及包装既有 vnode 的场景。

## 何时使用 / 何时不用

- 用：需要在渲染函数里显式传 slots 对象（具名插槽、作用域插槽）。
- 用：包装或改写已有 vnode 的属性（配合 `cloneVNode`）。
- 用：编写指令、插件、渲染器扩展，需要最贴近底层的 vnode 构造。
- 不用：普通渲染函数，用 `h` 更简洁，它会处理常见归一化。
- 不用：模板能表达的结构，优先写模板。
- 不用：手写 `openBlock` / `createBlock` 等编译器内部 API，它们不属于公开契约，跨版本可能变化。

## 签名与返回值

```ts
createVNode(type, props?, children?): VNode
```

| 参数       | 类型                              | 说明与默认值                                    |
| ---------- | --------------------------------- | ----------------------------------------------- |
| `type`     | 字符串 / 组件 / `Fragment` 等符号 | 标签名、组件定义或内置特殊类型                  |
| `props`    | 对象或 `null`                     | 原样作为 props；`class`、`style` 不会被额外合并 |
| `children` | 字符串 / 数组 / 插槽对象          | 组件要传插槽对象 `{ default: () => ... }`       |
| 返回值     | `VNode`                           | 只能挂载一次，复用同一对象需要 `cloneVNode`     |

## 使用规范

1. 组件的 children 必须写成插槽对象：`createVNode(Comp, null, { default: () => '内容' })`；直接传字符串在开发环境会得到「非函数插槽」告警。
2. props 不做归一化：class 需要自己拼字符串或数组，style 需要自己合并，这一点与 `h` 不同。
3. vnode 是有状态的：同一个 vnode 对象第二次挂载必须 `cloneVNode`，否则会拿到已挂载标记导致渲染异常。
4. `key` 写在 props 里（`{ key: row.id }`），列表渲染缺失 `key` 会退化为就地复用。
5. 事件写成 `onXxx`（如 `onClick`），不要写 `@click` 这类模板语法；修饰符不存在，需要自己 `preventDefault`。
6. 只在确实需要控制插槽结构时下沉到 `createVNode`，其余场景用 `h` 可读性更好。

## 反例

```ts
// 错误：组件 children 直接传字符串，开发环境告警且插槽取不到内容
createVNode(MyPanel, { title: '详情' }, '内容')

// 错误：class 写成对象期望自动合并，createVNode 不做归一化
createVNode('div', { class: { active: true, large: true } })
```

## 示例

```ts
import { createVNode, cloneVNode, Fragment } from 'vue'
import MyPanel from './MyPanel.vue'

// 显式构造具名插槽 + 作用域插槽
const panel = createVNode(
  MyPanel,
  { title: '订单详情' },
  {
    default: () => '主体内容',
    footer: ({ readonly }: { readonly: boolean }) =>
      createVNode('button', { disabled: readonly, onClick: () => {} }, '保存'),
  },
)

// 多根节点用 Fragment 包裹
const multiRoot = createVNode(Fragment, null, [
  createVNode('h3', null, '标题'),
  createVNode('p', null, '正文'),
])

// 复用已构造的 vnode 前先克隆，避免重复挂载
const second = cloneVNode(panel, { title: '客户详情' })
```
