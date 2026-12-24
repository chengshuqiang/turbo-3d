---
skill: vue3
title: onRenderTriggered
category: 生命周期
names: [onRenderTriggered]
summary: 开发期调试钩子，渲染依赖变化触发重渲染时输出原因
---

# `onRenderTriggered`

> 返回目录：[index.md](../index.md)

## 用途

在某个响应式依赖的变化导致组件重新渲染时执行，输出触发变化的键与新值、旧值。
属于生命周期钩子中的调试能力，仅在开发环境生效，用于定位重复渲染的具体来源。

## 何时使用 / 何时不用

- 用：组件频繁重渲染，需要确认是哪个字段导致的。
- 用：验证 `shallowRef`、`markRaw` 是否真的避免了深层追踪。
- 用：排查「父组件更新导致整棵子树重渲染」。
- 不用：生产环境监控，构建时会被剔除。
- 不用：想响应变化执行逻辑，用 `watch`。

## 签名与返回值

```ts
onRenderTriggered(hook: (e: DebuggerEvent) => void): void
```

无返回值；`DebuggerEvent` 含 `target`、`key`、`type`、`newValue`、`oldValue`。

| 参数 / 选项 | 类型                                    | 说明与默认值           |
| ----------- | --------------------------------------- | ---------------------- |
| `hook`      | `(e: DebuggerEvent) => void`            | 依赖变化触发渲染时执行 |
| `e.type`    | `'set' \| 'add' \| 'delete' \| 'clear'` | 变更类型               |
| `e.key`     | `string \| symbol`                      | 触发变更的属性名       |
| 生效环境    | 开发环境                                | 生产构建中不生效       |

## 使用规范

1. 仅开发期有效，不要作为业务逻辑的一部分提交。
2. 回调内禁止修改状态，会触发新的渲染并可能形成循环。
3. `newValue` 可能是大对象，打印前先裁剪，避免控制台卡顿。
4. 输出信息做条件过滤，只关注特定字段时提前 `return`。
5. 它只统计渲染依赖，`watch` 等副作用触发不在其中。
6. 与 `onRenderTracked` 配合使用：前者看「谁被依赖」，后者看「谁触发了更新」。

## 反例

```ts
// 错误：打印完整对象，控制台被大对象淹没
onRenderTriggered((e) => console.log(e))

// 错误：在回调内触发状态变更，造成无限重渲染
onRenderTriggered(() => (count.value = 0))
```

## 示例

```ts
import { onRenderTracked, onRenderTriggered, ref } from 'vue'

const keyword = ref('')
const page = ref(1)

if (import.meta.env.DEV) {
  onRenderTracked((e) => console.debug('[track]', String(e.key)))
  // 只看 page 如何触发重渲染
  onRenderTriggered((e) => {
    if (e.key !== 'page') return
    console.debug('[trigger]', e.type, e.oldValue, '->', e.newValue)
  })
}
```
