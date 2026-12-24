---
skill: vue3
title: render
category: 全局 API
names: [render]
summary: 把 vnode 渲染到指定容器，用于命令式弹层与非 SFC 场景，无应用上下文
---

# `render`

> 返回目录：[index.md](../index.md)

## 用途

把 vnode 渲染到任意 DOM 容器，`render(null, container)` 用于卸载。它是 `createApp().mount()` 的底层能力，但不创建应用实例：没有 `app.config`、没有 `app.use` 插件、没有 `app.provide` 的依赖注入。用于命令式弹层（Toast、确认框、图片预览）、自定义指令里挂载内容、把 Vue 组件嵌入第三方库托管的 DOM 节点。

## 何时使用 / 何时不用

- 用：需要在任意时刻手动创建 / 销毁一段 Vue 渲染内容（服务函数式 UI）。
- 用：自定义指令里给元素挂一段组件内容。
- 用：把 Vue 组件嵌进非 Vue 管理的 DOM（图表 tooltip、地图弹窗）。
- 不用：整个应用入口，用 `createApp` + `mount`。
- 不用：只想根据条件显示内容，用 `v-if` / `Teleport`。
- 不用：需要插件、全局组件、`provide` 的应用级场景，`render` 拿不到这些上下文。

## 签名与返回值

```ts
render(vnode: VNode | null, container: Element | ShadowRoot): void
```

| 参数        | 类型                    | 说明与默认值                                                     |
| ----------- | ----------------------- | ---------------------------------------------------------------- |
| `vnode`     | `VNode \| null`         | 传 `null` 即卸载并清空容器                                       |
| `container` | `Element \| ShadowRoot` | 目标容器，通常自己 `document.createElement('div')` 并挂到 `body` |
| 返回值      | `void`                  | 无返回值，需要自己管理容器与清理时机                             |

## 使用规范

1. 容器自己创建、自己移除：`document.body.appendChild(el)` → `render(vnode, el)` → 关闭时 `render(null, el)` + `el.remove()`，只做一半会留下空 div。
2. 同一容器连续 `render` 会走 patch 流程复用节点，但同一 vnode 对象不能跨容器复用，需要重新构造或 `cloneVNode`。
3. `render` 渲染的内容没有全局配置：用到 Element Plus 等组件库的组件时，必须在 vnode 外层自己再包 `ConfigProvider`，否则语言、主题不生效。
4. 响应式更新需要自己驱动：内容依赖响应式数据时，用 `effectScope` 包一层并在 scope 内 `effect` 或 `watch` 重新 `render`，否则数据变了视图不会更新。
5. 卸载必须 `render(null, container)`，直接删 DOM 节点不会触发组件 `onUnmounted`，定时器与事件监听会泄漏。
6. SSR 环境没有 `container`，服务端渲染路径不要走这段逻辑，按 `typeof document === 'undefined'` 提前返回。

## 反例

```ts
// 错误：只删 DOM 不卸载组件，onUnmounted 不触发，监听与定时器泄漏
const el = document.createElement('div')
document.body.appendChild(el)
render(h(Toast, { text: '已保存' }), el)
setTimeout(() => el.remove(), 2000)

// 错误：数据变了却不再 render，视图永远停在首帧
const count = ref(0)
render(h('span', count.value), el)
```

## 示例

```ts
import { effectScope, h, render, ref, watch } from 'vue'
import ConfirmCard from './ConfirmCard.vue'

export function confirm(message: string) {
  const container = document.createElement('div')
  document.body.appendChild(container)

  const visible = ref(true)
  const scope = effectScope()

  const destroy = () => {
    scope.stop() // 先停副作用
    render(null, container) // 再卸载组件，触发 onUnmounted
    container.remove()
  }

  scope.run(() => {
    // 依赖 visible 的变化重新渲染，直到置为 false
    watch(
      visible,
      (value) => {
        render(
          value ? h(ConfirmCard, { message, onClose: () => (visible.value = false) }) : null,
          container,
        )
        if (!value) destroy()
      },
      { immediate: true },
    )
  })
}
```
