---
skill: vue3
title: nextTick
category: 组合式：组件实例
names: [nextTick]
summary: 等待 DOM 更新完成后再执行回调或继续代码
---

# `nextTick`

> 返回目录：[index.md](../index.md)

## 用途

返回一个在下次 DOM 更新循环结束后 resolve 的 Promise，用于读取更新后的最新 DOM。
属于组合式 API 中的调度工具，因为 Vue 的 DOM 更新是异步批处理的，改完数据不能立即读 DOM。

## 何时使用 / 何时不用

- 用：修改数据后需要读取元素尺寸、滚动高度。
- 用：渲染完成后聚焦输入框、滚动到指定位置。
- 用：`v-if` 切换后立即操作新出现的元素。
- 不用：需要持续监听 DOM 变化，用 `watchPostEffect` 或 `ResizeObserver`。
- 不用：读取与更新无关的静态 DOM，直接读即可。

## 签名与返回值

```ts
nextTick<T = void>(fn?: () => T): Promise<T>
```

返回 Promise；传入回调时回调在 DOM 更新后执行，返回值也会被 Promise 包装。

| 参数 / 选项 | 类型               | 说明与默认值             |
| ----------- | ------------------ | ------------------------ |
| `fn`        | `() => T`          | 可选回调，DOM 更新后执行 |
| 返回值      | `Promise<T>`       | 可用于 `await`           |
| 时机        | 同一次更新批次之后 | 多次调用会合并到同一批   |

## 使用规范

1. 修改响应式数据后不能立即读 DOM，必须 `await nextTick()` 或放进回调。
2. 它只等一次更新批次，条件渲染后元素可能仍不存在，需判空。
3. 不要在循环里逐次 `await nextTick()`，先在循环外改完数据再统一等待。
4. 组件内更推荐用 `watchPostEffect` 表达「依赖变化后读 DOM」，语义更清晰。
5. SSR 阶段没有 DOM 更新，`nextTick` 无实际作用，服务端逻辑不要依赖它。
6. 需要取消的场景下自行判断组件是否已卸载，避免对已销毁元素操作。

## 反例

```ts
// 错误：改完数据立即读高度，拿到的是更新前的值
visible.value = true
panel.value!.scrollHeight

// 错误：在循环中逐次等待，产生大量微任务
for (const item of list.value) {
  item.show = true
  await nextTick()
}
```

## 示例

```ts
import { nextTick, ref, useTemplateRef } from 'vue'

const visible = ref(false)
const panel = useTemplateRef<HTMLDivElement>('panel')

async function expand() {
  visible.value = true
  // 触发了 v-if，需等 DOM 更新后再测量
  await nextTick()
  const el = panel.value
  if (!el) return // 元素可能因其他条件未渲染
  el.scrollTop = el.scrollHeight
}
```
