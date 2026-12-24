---
skill: vue3
title: resolveDirective
category: 全局 API
names: [resolveDirective]
summary: 在渲染函数中按注册名解析自定义指令，配合 withDirectives 使用
---

# `resolveDirective`

> 返回目录：[index.md](../index.md)

## 用途

在渲染函数里按名字查找已注册的自定义指令，得到指令定义对象后交给 `withDirectives` 挂载。
属于全局 API 中的渲染辅助函数，仅服务于手写渲染函数场景，模板中由编译器自动完成。

## 何时使用 / 何时不用

- 用：渲染函数中需要给动态生成的节点套用 `v-focus` 之类的全局指令。
- 用：指令名由配置决定，需要在运行时解析。
- 用：封装渲染工厂函数，统一给节点加埋点或权限指令。
- 不用：模板中直接写指令，无需手动解析。
- 不用：能在组件内用组合式函数实现的逻辑，指令不适合承载业务。

## 签名与返回值

```ts
resolveDirective(name: string): Directive | undefined
```

解析成功返回 `Directive`；未注册返回 `undefined`，不抛错但会输出开发期警告。

| 参数 / 选项 | 类型                                                    | 说明与默认值           |
| ----------- | ------------------------------------------------------- | ---------------------- |
| `name`      | `string`                                                | 注册名，不带 `v-` 前缀 |
| 返回值      | `Directive \| undefined`                                | 必须先判空再使用       |
| 使用方式    | `withDirectives(vnode, [[dir, value, arg, modifiers]])` | 指令必须经该函数挂载   |

## 使用规范

1. 只能在渲染函数内调用，依赖当前实例的指令注册表。
2. 返回值可能为 `undefined`，判空后再传入 `withDirectives`，否则运行时报错。
3. 名字不带 `v-` 前缀，写 `'focus'` 而不是 `'v-focus'`。
4. 局部指令需在组件 `directives` 选项中注册，否则全局解析不到。
5. 参数与修饰符通过元组后两位传入，不要拼接到指令名里。
6. SSR 下客户端钩子不执行，服务端属性需指令自身提供 `getSSRProps`。

## 反例

```ts
// 错误：不判空直接挂载，未注册时抛错
return withDirectives(h('input'), [[resolveDirective('focus')]])
// 错误：指令名带 v- 前缀，永远解析不到
const focus = resolveDirective('v-focus')
```

## 示例

```ts
import { defineComponent, h, resolveDirective, withDirectives } from 'vue'

export default defineComponent({
  name: 'SearchBox',
  directives: {
    focus: {
      mounted(el: HTMLElement) {
        el.querySelector('input')?.focus()
      },
    },
  },
  setup() {
    return () => {
      const focus = resolveDirective('focus')
      const input = h('input', { class: 'search-input' })
      // 判空后再挂载，未注册时退回普通渲染
      return focus ? withDirectives(input, [[focus]]) : input
    }
  },
})
```
