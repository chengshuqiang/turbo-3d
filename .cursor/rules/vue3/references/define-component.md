---
skill: vue3
title: defineComponent
category: 全局 API
names: [defineComponent]
summary: 为 Options API 与渲染函数组件提供类型推导，script setup 场景不需要它
---

# `defineComponent`

> 返回目录：[index.md](../index.md)

## 用途

在 `.ts` 文件里定义组件时用它包裹选项对象，让 `props`、`emits`、`setup` 返回值、`this` 都获得类型推导与模板类型检查。它对运行时几乎无副作用（返回的仍是同一个选项对象），主要价值在类型层：告诉 TypeScript「这是一个组件定义」而不是普通对象。

## 何时使用 / 何时不用

- 用：在 `.ts` / `.tsx` 中定义组件（渲染函数组件、函数式组件、高阶组件产物）。
- 用：维护 Options API 组件，需要 `this` 上的 `$refs`、`props`、`data` 类型提示。
- 用：需要给接收 props 的函数式组件声明类型（`defineComponent((props) => ...)` 配合 `props` 选项）。
- 不用：`<script setup>` 单文件组件，`defineProps` / `defineEmits` 已提供等价能力。
- 不用：只是想给普通工具函数标注类型，用 `defineComponent` 只会增加噪音。
- 不用：在 `.vue` 里再套一层 `defineComponent({ setup() {} })`，属于把简单组件写复杂。

## 签名与返回值

```ts
defineComponent(options: ComponentOptions): ComponentOptions
defineComponent(setupFn: (props) => any): ComponentOptions
```

| 参数 / 选项     | 类型         | 说明与默认值                                 |
| --------------- | ------------ | -------------------------------------------- |
| `options.props` | 对象或数组   | 需要类型提示时用 `PropType<T>` 标注复杂类型  |
| `options.emits` | 数组或对象   | 用对象形式可对事件参数做类型校验             |
| `options.setup` | 函数         | 返回对象或渲染函数；返回函数时即成为渲染函数 |
| 返回值          | 组件选项对象 | 可直接用于 `components` 注册或 `h()`         |

## 使用规范

1. 只在 `.ts` 侧使用；`.vue` 里已经有 `defineProps` 等宏，重复包裹会让 `props` 出现两份声明。
2. 复杂 prop 类型必须显式 `PropType`：`props: { rows: { type: Array as PropType<Order[]>, default: () => [] } }`，否则模板里只能拿到 `any[]`。
3. 函数式组件不要在外部再包 `defineComponent` 两次：`defineComponent(fn)` 一次即可，重复包裹不影响运行但会干扰类型。
4. 需要对外暴露方法时，Options API 用 `expose` 选项，`<script setup>` 用 `defineExpose`，不要混用两套机制。
5. 定义好的组件要 `markRaw` 后再放进响应式数据，否则会被深度代理，模板里出现性能告警与不必要的依赖收集。
6. 不要在 `defineComponent` 外面再断言 `as Component`，类型信息会被擦掉，props 校验失效。

## 反例

```ts
// 错误：props 用 Array 简写，模板里 rows 是 any[]，字段拼错也发现不了
export const OrderTable = defineComponent({
  props: { rows: { type: Array, default: () => [] } },
  setup(props) {
    return () => h('div', props.rows.length)
  },
})
```

## 示例

```ts
import { defineComponent, h, type PropType } from 'vue'

interface Order {
  id: string
  no: string
}

export const OrderTable = defineComponent({
  name: 'OrderTable',
  props: {
    // 复杂类型用 PropType 标注，模板与 setup 内都能拿到元素类型
    rows: { type: Array as PropType<Order[]>, required: true },
    emptyText: { type: String, default: '暂无数据' },
  },
  emits: {
    select: (id: string) => typeof id === 'string',
  },
  setup(props, { emit }) {
    return () =>
      props.rows.length
        ? h(
            'ul',
            props.rows.map((row) =>
              h('li', { key: row.id, onClick: () => emit('select', row.id) }, row.no),
            ),
          )
        : h('p', props.emptyText)
  },
})
```
