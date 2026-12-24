---
skill: vue3
title: triggerRef
category: 响应式：工具
names: [triggerRef]
summary: 手动触发 shallowRef 的依赖更新，用于内部变更后同步视图
---

# `triggerRef`

> 返回目录：[index.md](../index.md)

## 用途

强制触发依赖某个浅层 `ref` 的副作用与渲染，用于内部数据已变但引用未变的场景。
属于响应式工具 API，主要配合 `shallowRef` 使用，弥补浅层代理不追踪内部变更的短板。

## 何时使用 / 何时不用

- 用：`shallowRef` 内部数组被改变（`push`、`splice`）后需要刷新视图。
- 用：第三方实例内部状态更新后，需要让依赖它的模板重新渲染。
- 用：与外部非响应式数据源同步后手动通知视图。
- 不用：普通 `ref` 的常规写入，赋值本身就会触发更新。
- 不用：需要逐字段响应的场景，改用 `ref` 或 `reactive`。

## 签名与返回值

```ts
triggerRef(ref: ShallowRef): void
```

无返回值；会立即把依赖该 ref 的副作用标记为需要重新执行。

| 参数 / 选项 | 类型                | 说明与默认值                    |
| ----------- | ------------------- | ------------------------------- |
| `ref`       | `ShallowRef`        | 目标引用，传普通 `Ref` 也可调用 |
| 返回值      | `void`              | 无返回                          |
| 触发范围    | 依赖该 ref 的副作用 | 不影响其内部对象的其他依赖      |

## 使用规范

1. 它是补救手段，优先考虑「整体替换引用」而不是手动触发。
2. 对深层 `ref` 使用意义不大，赋值已经能触发，滥用会造成重复渲染。
3. 一次批处理内多次调用只会产生一次渲染，但仍建议合并到末尾统一调用。
4. 触发后视图更新是异步的，需要读取 DOM 时配合 `nextTick`。
5. 不要在渲染函数中调用，会形成「渲染 → 触发 → 渲染」的循环。
6. SSR 中调用无意义，服务端没有依赖收集后的渲染调度。

## 反例

```ts
// 错误：在渲染函数中触发，造成无限循环
const Comp = () => {
  triggerRef(list)
  return h('div', list.value.length)
}

// 错误：期望 triggerRef 让内部对象的深层修改被追踪
```

## 示例

```ts
import { shallowRef, triggerRef } from 'vue'

// 大数组用 shallowRef，避免逐项代理
const rows = shallowRef<Row[]>([])

function append(row: Row) {
  rows.value.push(row) // 引用未变，不会自动更新
  triggerRef(rows) // 手动通知依赖刷新
}

// 更推荐：整体替换引用，无需手动触发
function replace(next: Row[]) {
  rows.value = next
}
```
