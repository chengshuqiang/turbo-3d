---
skill: vue3
title: onBeforeUpdate
category: 生命周期
names: [onBeforeUpdate]
summary: 组件更新前触发，DOM 尚未打补丁，适合读取旧 DOM 做对比
---

# `onBeforeUpdate`

> 返回目录：[index.md](../index.md)

## 用途

在响应式数据变化、组件即将重新渲染之前执行，此时 DOM 仍是上一次的结果。
属于生命周期钩子，用于对比新旧 DOM 状态或记录滚动位置等更新前快照。

## 何时使用 / 何时不用

- 用：更新前记录滚动位置，更新后恢复。
- 用：对比渲染前后的列表长度以决定是否重新测量。
- 用：更新前保存焦点元素，更新后还原。
- 不用：需要更新后的 DOM，用 `onUpdated` 或 `watchPostEffect`。
- 不用：只是响应数据变化做逻辑，用 `watch` 更精确。

## 签名与返回值

```ts
onBeforeUpdate(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；每次组件更新前执行，首次挂载不会触发。

| 参数 / 选项 | 类型                        | 说明与默认值                 |
| ----------- | --------------------------- | ---------------------------- |
| `hook`      | `() => void`                | 更新前执行的回调             |
| `target`    | `ComponentInternalInstance` | 一般省略                     |
| 触发次数    | 每次更新                    | 与是否由自身数据变化触发无关 |

## 使用规范

1. 此阶段 DOM 未更新，读到的是旧值，不要拿它做最新布局计算。
2. 禁止在这里修改响应式状态，会触发新一轮更新，容易形成循环。
3. 需要精确定位数据变化时用 `watch`，`onBeforeUpdate` 无法区分变化来源。
4. 与 `onUpdated` 成对使用时要保证状态对称，否则会残留临时标记。
5. 频繁更新场景下钩子执行次数多，内部逻辑保持轻量。
6. SSR 中不会触发，服务端逻辑不要依赖。

## 反例

```ts
// 错误：在更新前修改状态，触发再次更新，形成循环
onBeforeUpdate(() => {
  list.value.push({ id: nextId() })
})

// 错误：以为这里能读到最新渲染结果
onBeforeUpdate(() => {
  height.value = box.value!.offsetHeight
})
```

## 示例

```ts
import { nextTick, onBeforeUpdate, onUpdated, ref, useTemplateRef } from 'vue'

const list = ref<string[]>([])
const box = useTemplateRef<HTMLDivElement>('box')
let prevScroll = 0

// 更新前保存旧滚动位置
onBeforeUpdate(() => {
  prevScroll = box.value?.scrollTop ?? 0
})

// 更新后按需恢复，只在新内容追加时保持位置
onUpdated(() => {
  const el = box.value
  if (!el) return
  el.scrollTop = prevScroll
})
```
