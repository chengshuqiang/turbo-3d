---
skill: vue3
title: app.directive
category: 全局 API
names: [app.directive]
summary: 在应用实例上注册全局自定义指令，供所有模板以 v- 前缀使用
---

# `app.directive`

> 返回目录：[index.md](../index.md)

## 用途

注册全局自定义指令，注册后所有组件模板都能以 `v-xxx` 使用，用于封装对 DOM 的底层操作。
属于全局 API 中的应用实例方法，替代 Vue 2 的 `Vue.directive`，只在当前 app 内生效。

## 何时使用 / 何时不用

- 用：权限控制，如 `v-permission="'user:edit'"` 无权限时移除节点。
- 用：埋点上报，如 `v-track` 统一绑定监听并在卸载时解绑。
- 不用：能通过 props 或组合式函数表达的逻辑，指令难测试且不利类型推导。
- 不用：样式切换，写 `:class` 更直观且 SSR 友好。
- 不用：需要读取组件内部状态的场景，改用 composable。

## 签名与返回值

```ts
app.directive(name: string, directive: Directive): this
app.directive(name: string): Directive | undefined
```

注册返回 app 可链式调用；只传名字时返回已注册指令或 `undefined`。

| 参数 / 选项 | 类型                    | 说明与默认值                                                                  |
| ----------- | ----------------------- | ----------------------------------------------------------------------------- |
| `name`      | `string`                | 不带 `v-` 前缀，模板写 `v-focus` 时传 `'focus'`                               |
| `directive` | `Directive`             | 含 `created/beforeMount/mounted/beforeUpdate/updated/beforeUnmount/unmounted` |
| 函数简写    | `(el, binding) => void` | 仅在 `mounted` 与 `updated` 时调用                                            |
| `binding`   | `object`                | `value` 为表达式值，`arg` 为参数，`modifiers` 为修饰符                        |

## 使用规范

1. 在 `app.mount()` 之前注册，挂载后再注册对已编译模板无效。
2. 指令名不带 `v-`，模板侧才写 `v-`；命名用 kebab-case。
3. 触达 DOM 只能放在 `mounted` 及之后，`created` 阶段拿不到真实元素。
4. `mounted` 中绑定的监听与定时器必须在 `unmounted` 中对称清理。
5. SSR 下指令不执行，需要输出服务端属性时额外导出 `getSSRProps`。

## 反例

```ts
// 错误：注册名带 v- 前缀，模板需写 v-v-focus 才能命中
app.directive('v-focus', { mounted: (el) => el.focus() })
// 错误：在 created 中访问 DOM，此时元素尚未创建
app.directive('auto-size', { created: (el) => (el.style.height = '40px') })
```

## 示例

```ts
// directives/clickOutside.ts
import type { Directive } from 'vue'

type Handler = (e: MouseEvent) => void
const key = '__outside__'

export const vClickOutside: Directive<HTMLElement, Handler> = {
  mounted(el, binding) {
    const handler = (e: MouseEvent) => {
      if (!el.contains(e.target as Node)) binding.value(e)
    }
    el[key] = handler // 存到元素上，供卸载时对称解绑
    document.addEventListener('click', handler)
  },
  unmounted(el) {
    document.removeEventListener('click', el[key])
  },
}
```
