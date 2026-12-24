---
skill: vue3
title: onBeforeMount
category: 生命周期
names: [onBeforeMount]
summary: 挂载开始前触发，此时尚未创建 DOM，适合最后一次调整初始状态
---

# `onBeforeMount`

> 返回目录：[index.md](../index.md)

## 用途

在组件首次挂载到 DOM 之前执行，此时渲染函数即将调用，但真实元素还不存在。
属于生命周期钩子，用于在渲染前做最后一次状态准备，实际业务中使用频率较低。

## 何时使用 / 何时不用

- 用：渲染前需要基于 props 计算一次初始状态。
- 用：需要在 SSR 与客户端都执行一次的同步初始化。
- 用：调试渲染前的数据快照。
- 不用：需要 DOM，用 `onMounted`。
- 不用：只是派生数据，用 `computed` 更合适。

## 签名与返回值

```ts
onBeforeMount(hook: () => void, target?: ComponentInternalInstance): void
```

无返回值；只在首次挂载前执行一次，更新时不会再次触发。

| 参数 / 选项 | 类型                        | 说明与默认值     |
| ----------- | --------------------------- | ---------------- |
| `hook`      | `() => void`                | 挂载前执行的回调 |
| `target`    | `ComponentInternalInstance` | 一般省略         |
| 执行次数    | 1 次                        | 仅首次挂载前     |

## 使用规范

1. 此阶段拿不到 DOM，`useTemplateRef` 的值仍为 `null`，不要访问元素。
2. 在 SSR 中同样会执行，禁止访问 `window`、`document`。
3. 派生状态优先用 `computed`，不要在这里手工同步一份副本。
4. `setup` 已经执行完毕，这里再改状态仍会影响首次渲染。
5. 需要在挂载后执行的一次性逻辑放 `onMounted`，避免两个钩子分散职责。
6. 子组件的 `onBeforeMount` 先于父组件执行，跨组件初始化顺序需要留意。

## 反例

```ts
// 错误：此时 DOM 还不存在，读取元素直接报错
onBeforeMount(() => {
  el.value!.focus()
})

// 错误：在 SSR 中访问浏览器 API，服务端渲染直接崩溃
onBeforeMount(() => localStorage.getItem('token'))
```

## 示例

```ts
import { onBeforeMount, ref } from 'vue'

interface Props {
  initialPage: number
}
const props = defineProps<Props>()

const page = ref(props.initialPage)
const ready = ref(false)

// 挂载前做最后一次状态准备，会体现在首次渲染结果中
onBeforeMount(() => {
  if (Number.isNaN(page.value)) page.value = 1
  ready.value = true
})
```
