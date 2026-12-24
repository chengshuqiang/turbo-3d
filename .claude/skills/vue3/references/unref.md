---
skill: vue3
title: unref
category: 响应式：工具
names: [unref]
summary: 取 ref 的 .value，普通值原样返回，用于兼容两种入参
---

# `unref`

> 返回目录：[index.md](../index.md)

## 用途

如果是 `ref` 就返回 `.value`，否则原样返回，是最轻量的响应式解包方式。
属于响应式工具 API，用于编写同时接受普通值与 `ref` 的函数，等价于 `isRef(x) ? x.value : x`。

## 何时使用 / 何时不用

- 用：工具函数入参允许「值或 ref」，内部统一取值。
- 用：把 `props` 的可选 ref 字段转成具体值参与计算。
- 用：日志与上报中取其当前值，避免打印整个 ref 对象。
- 不用：入参还可能是 getter，用 `toValue`。
- 不用：模板中取值，模板已自动解包。

## 签名与返回值

```ts
unref<T>(ref: MaybeRef<T>): T
```

传入 `ref` 返回 `.value`，传入普通值原样返回；不创建新的响应式关系。

| 参数 / 选项 | 类型          | 说明与默认值                |
| ----------- | ------------- | --------------------------- |
| `ref`       | `T \| Ref<T>` | 普通值或 ref，不支持 getter |
| 返回值      | `T`           | 当前值快照                  |
| 是否响应式  | 否            | 返回值脱离响应式追踪        |

## 使用规范

1. 入参可能为 getter 时用 `toValue`，`unref` 不认识函数。
2. 返回值是快照，要在 `computed` / `watch` 内调用才会随依赖更新。
3. 不要在 `setup` 顶层解包后长期持有，后续变化捕获不到。
4. 模板里不需要它，重复解包会得到 `undefined`。
5. 它不参与依赖收集，不能替代在响应式上下文中读取 `.value`。
6. 泛型可显式声明以保留联合类型，避免推导成 `unknown`。

## 反例

```ts
// 错误：在 setup 顶层解包，后续 count 变化不会被感知
const snapshot = unref(count)
watch(snapshot, handler)

// 错误：把 getter 传给 unref，返回的是函数本身
const value = unref(() => count.value)
```

## 示例

```ts
import { computed, unref, type MaybeRef } from 'vue'

// 入参允许普通值或 ref，内部统一取值
export function formatPrice(price: MaybeRef<number>, unit = '元') {
  const value = unref(price)
  return `${value.toFixed(2)} ${unit}`
}

// 在响应式上下文中解包，才能随依赖更新
export function usePriceText(price: MaybeRef<number>) {
  return computed(() => formatPrice(unref(price)))
}
```
