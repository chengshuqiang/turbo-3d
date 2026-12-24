---
skill: vue3
title: onUpdated
category: 生命周期
names: [onUpdated]
summary: 组件每次重新渲染完成后触发，此时 DOM 已更新可读取最新布局
---

# `onUpdated`

> 返回目录：[index.md](../index.md)

## 用途

在组件因响应式数据变化而重新渲染、DOM 打补丁完成之后执行。
属于生命周期钩子，用于读取最新的 DOM 尺寸、位置或与第三方库同步布局。

## 何时使用 / 何时不用

- 用：更新后需要重新测量元素高度并同步样式。
- 用：更新后把第三方实例的尺寸与容器对齐（如 `resize`）。
- 用：更新后恢复滚动位置或焦点。
- 不用：只需在特定数据变化时执行，用 `watch` 配合 `flush: 'post'`。
- 不用：首次挂载的初始化，用 `onMounted`。

## 签名与返回值

```ts
onUpdated(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；父组件的 `onUpdated` 在其所有子组件更新完成后触发。

| 参数 / 选项 | 类型                        | 说明与默认值                 |
| ----------- | --------------------------- | ---------------------------- |
| `hook`      | `() => void`                | 更新完成后执行的回调         |
| `target`    | `ComponentInternalInstance` | 一般省略                     |
| 触发次数    | 每次更新                    | 无法区分是哪次数据变化引起的 |

## 使用规范

1. 禁止在钩子里修改状态，会触发新的更新，极易形成无限循环。
2. 无法知道具体是哪个字段变化，需要精确响应请用带 getter 的 `watch`。
3. 更新后读取尺寸再写回样式可能引起额外回流，合并读写或节流处理。
4. 子组件先于父组件更新，父级需要子级最新 DOM 时此顺序是有利的。
5. 高频更新场景下钩子执行次数多，内部逻辑保持轻量。
6. SSR 中不会触发，服务端逻辑不要依赖。

## 反例

```ts
// 错误：在更新钩子里改状态，形成无限更新循环
onUpdated(() => {
  count.value++
})

// 错误：用 onUpdated 代替精确监听，导致每次更新都发请求
onUpdated(() => fetchList())
```

## 示例

```ts
import { onMounted, onUpdated, ref, useTemplateRef } from 'vue'

const text = ref('')
const textarea = useTemplateRef<HTMLTextAreaElement>('textarea')
const height = ref(40)

function autoSize() {
  const el = textarea.value
  if (!el) return
  // 先重置再测量，避免高度只增不减
  el.style.height = 'auto'
  height.value = Math.min(el.scrollHeight, 240)
}

onMounted(autoSize)
onUpdated(autoSize) // 内容变化后重新测量
```
