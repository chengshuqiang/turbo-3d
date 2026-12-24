---
skill: vue3
title: withDirectives
category: 全局 API
names: [withDirectives]
summary: 在渲染函数中把自定义指令挂到 vnode 上，等价模板指令写法
---

# `withDirectives`

> 返回目录：[index.md](../index.md)

## 用途

给渲染函数创建的 vnode 挂载一个或多个自定义指令，让指令钩子作用于该节点的 DOM。
属于全局 API 中的渲染辅助函数，是模板指令在渲染函数中的等价形式。

## 何时使用 / 何时不用

- 用：`h` 创建的节点需要使用 `v-focus`、`v-permission` 等自定义指令。
- 用：指令需要接收动态参数或修饰符，模板无法直接表达时。
- 用：编写渲染层工具函数，统一给节点加权限或埋点指令。
- 不用：模板里直接写指令即可，无需调用该函数。
- 不用：能通过 props 或 `:class` 表达的效果，指令会增加调试难度。

## 签名与返回值

```ts
withDirectives(vnode: VNode, directives: DirectiveArguments): VNode
type DirectiveArguments = Array<[Directive, value?, arg?: string, modifiers?: Record<string, boolean>]>
```

返回带指令元信息的新 vnode，必须参与渲染才生效。

| 参数 / 选项  | 类型                      | 说明与默认值                              |
| ------------ | ------------------------- | ----------------------------------------- |
| `vnode`      | `VNode`                   | 由 `h` 创建的目标节点，必填               |
| `directives` | `DirectiveArguments`      | 元组数组，每项 `[指令, 值, 参数, 修饰符]` |
| `value`      | `any`                     | 对应 `v-xxx="value"` 的值                 |
| `arg`        | `string`                  | 对应 `v-xxx:arg` 的参数名                 |
| `modifiers`  | `Record<string, boolean>` | 对应 `.a.b` 修饰符，如 `{ stop: true }`   |

## 使用规范

1. 只能在渲染函数内使用，返回的 vnode 必须被返回或放入 children。
2. `vnode` 必须先创建好，该函数不会替你生成节点。
3. 指令对象可能来自 `resolveDirective`，必须先判空再放入元组。
4. 指令内绑定的事件与定时器要在 `unmounted` 中清理。
5. 多个指令按数组顺序执行，与 `v-model` 混用时留意执行先后对 DOM 的影响。
6. SSR 只执行 `getSSRProps`，客户端钩子不跑，服务端需额外导出该方法。

## 反例

```ts
// 错误：调用了却没有使用返回值，指令完全不生效
withDirectives(h('input'), [[focusDir]])
return h('input')
// 错误：把字符串当指令传入，运行时直接崩溃
return withDirectives(h('input'), [['focus']])
```

## 示例

```ts
import { defineComponent, h, withDirectives, type PropType } from 'vue'
import { vPermission } from '../directives/permission'

interface Action {
  code: string
  label: string
}

export default defineComponent({
  name: 'ActionList',
  props: { actions: { type: Array as PropType<Action[]>, default: () => [] } },
  setup(props) {
    return () =>
      h(
        'div',
        { class: 'actions' },
        props.actions.map((action) =>
          withDirectives(h('button', { key: action.code, type: 'button' }, action.label), [
            [vPermission, action.code, 'role', { silent: true }],
          ]),
        ),
      )
  },
})
```
