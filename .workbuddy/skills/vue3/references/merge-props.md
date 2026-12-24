---
skill: vue3
title: mergeProps
category: 全局 API
names: [mergeProps]
summary: 合并多组 props，class/style 叠加、事件依次调用而非覆盖
---

# `mergeProps`

> 返回目录：[index.md](../index.md)

## 用途

把多个 props 对象合并成一个，`class` 与 `style` 会拼接，`onXxx` 事件合并为依次调用，其余属性后者覆盖前者。
属于全局 API 中的渲染辅助函数，典型场景是把默认属性与透传属性安全合并。

## 何时使用 / 何时不用

- 用：渲染函数里把内部默认 `class` 与外部传入的 `class` 合并。
- 用：包装组件同时保留自己绑定的事件与父级透传的事件。
- 用：多处 props 片段按优先级叠加（先默认，后覆盖）。
- 不用：合并普通业务数据，用展开运算符或 `Object.assign`。
- 不用：需要深合并嵌套对象，`mergeProps` 只做浅层规则合并。

## 签名与返回值

```ts
mergeProps(...args: Array<Record<string, any> | null | undefined>): Record<string, any>
```

返回新的 props 对象，输入不被修改，`null`/`undefined` 参数会被跳过。

| 参数 / 选项 | 类型                    | 说明与默认值                 |
| ----------- | ----------------------- | ---------------------------- |
| `...args`   | `Record<string, any>[]` | 待合并片段，按顺序叠加       |
| `class`     | 字符串、数组、对象      | 全部保留，最终由渲染器拍平   |
| `style`     | 字符串、对象、数组      | 合并为数组，后者覆盖同名属性 |
| `onXxx`     | 函数或函数数组          | 合并为数组，按顺序依次调用   |

## 使用规范

1. 只用于合并 props，不要用于合并表单值或业务数据，合并规则会破坏普通对象语义。
2. 事件合并后是数组，依赖 `typeof props.onClick === 'function'` 的代码需先适配。
3. 参数顺序即优先级，默认值放前、外部传入放后，外部覆盖才生效。
4. 每次调用都产生新对象，不要在模块作用域提前合并一次长期复用。
5. SSR 规则一致可用于渲染函数，但合并过程中不要读取 `window`。
6. 返回值类型宽松为 `Record<string, any>`，需要时自行声明结果类型。

## 反例

```ts
// 错误：用 Object.assign 合并，class 会被后一个完全覆盖
const props = Object.assign({ class: 'btn' }, attrs)

// 错误：以为事件只保留最后一个，实际两者都会执行
const props2 = mergeProps({ onClick: a }, { onClick: b })
```

## 示例

```ts
import { defineComponent, mergeProps, h } from 'vue'

export default defineComponent({
  name: 'BaseButton',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      // class 会叠加，onClick 会依次调用内部与外部的处理器
      const merged = mergeProps(
        { class: 'base-button', type: 'button', onClick: () => track('click') },
        attrs,
      )
      return h('button', merged, slots.default?.())
    }
  },
})
```
