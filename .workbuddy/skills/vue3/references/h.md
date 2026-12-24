---
skill: vue3
title: h
category: 全局 API
names: [h]
summary: 用函数式创建 VNode，供渲染函数与插槽透传场景使用
---

# `h`

> 返回目录：[index.md](../index.md)

## 用途

以函数调用方式创建虚拟节点，在 JavaScript 中描述视图结构，替代模板语法。
属于全局 API 中的渲染基础函数，是所有模板最终编译产物的底层形式。

## 何时使用 / 何时不用

- 用：需要按运行时条件动态拼装结构，模板难以表达的场景。
- 用：编写高阶组件或包装组件，需要透传与改写插槽内容。
- 用：在工具函数中返回一段可渲染内容，如动态表头渲染器。
- 不用：能用模板表达的结构，模板可读性更好且有编译期优化。
- 不用：只是条件渲染某个块，用 `v-if` 与 `<component :is>` 更直观。

## 签名与返回值

```ts
h(type: string | Component, props?: object | null, children?: string | number | Array<VNode> | Slot): VNode
```

返回 `VNode` 对象，必须由渲染函数返回或放进 children 才会真正渲染。

| 参数 / 选项 | 类型                        | 说明与默认值                                            |
| ----------- | --------------------------- | ------------------------------------------------------- |
| `type`      | `string \| Component`       | 标签名或组件定义，如 `'div'`、`MyComp`                  |
| `props`     | `object \| null`            | 事件写 `onClick`，`class`/`style` 可直接传，默认 `null` |
| `children`  | `string \| VNode[] \| Slot` | 文本、子节点数组或插槽函数                              |
| 插槽写法    | `{ default: () => [...] }`  | 组件插槽需以对象放在第三个参数                          |

## 使用规范

1. `props` 中的事件用 `onXxx` 驼峰写法，不要写模板里的 `@click`。
2. 子节点数组里的组件节点必须带唯一 `key`，否则列表更新会复用错误节点。
3. 传插槽时第三个参数传对象，每个插槽是返回数组的函数，不能直接传 `VNode`。
4. `h` 的结果是一次性快照，不要跨多次渲染缓存复用同一个 `VNode`。
5. 与 JSX 二选一，混用会让风格分裂并增加构建配置负担。
6. 渲染函数保持纯函数，副作用放到生命周期或 `watch` 中。

## 反例

```ts
// 错误：props 里写模板语法的事件名，监听不生效
h('button', { '@click': handler }, '点我') // 应写 onClick: handler
// 错误：把 VNode 直接当插槽传，插槽必须是函数
h(MyCard, null, h('span', '内容'))
```

## 示例

```ts
import { h, defineComponent, type PropType } from 'vue'

export default defineComponent({
  name: 'FieldRenderer',
  props: {
    type: { type: String as PropType<'text' | 'button'>, required: true },
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () => {
      if (props.type === 'button') {
        return h('button', { type: 'button', onClick: () => emit('update:modelValue', '') }, '清空')
      }
      return h('input', {
        value: props.modelValue,
        onInput: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).value),
      })
    }
  },
})
```
