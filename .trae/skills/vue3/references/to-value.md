---
skill: vue3
title: toValue
category: 响应式：工具
names: [toValue]
summary: 统一取普通值、ref 或 getter 的当前值，简化入参处理
---

# `toValue`

> 返回目录：[index.md](../index.md)

## 用途

接收普通值、`ref` 或 getter 函数，统一返回其当前值，省去手写多层判断。
属于响应式工具 API（Vue 3.3+），是编写宽松入参 composable 的推荐方式。

## 何时使用 / 何时不用

- 用：composable 入参希望同时支持 `ref`、getter 与普通值。
- 用：需要在非响应式上下文中把入参归一化为具体值。
- 用：替代 `isRef(x) ? x.value : x` 的重复写法。
- 不用：只需要兼容「值或 ref」，`unref` 就够了。
- 不用：需要在响应式上下文中持续追踪，应保留 ref 或 getter 本身。

## 签名与返回值

```ts
toValue<T>(source: MaybeRefOrGetter<T>): T
```

返回解析后的当前值；入参是 getter 时会立即调用它，因此结果是快照而非响应式引用。

| 参数 / 选项 | 类型                       | 说明与默认值                 |
| ----------- | -------------------------- | ---------------------------- |
| `source`    | `T \| Ref<T> \| (() => T)` | 普通值、ref 或 getter        |
| 返回值      | `T`                        | 立即求值的结果               |
| 版本要求    | Vue 3.3+                   | 低版本不存在，以安装版本为准 |

## 使用规范

1. 结果是快照，要在 `computed` / `watch` 内部调用才能随依赖更新。
2. 不要在 `setup` 顶层对 getter 求值后长期持有，后续变化捕获不到。
3. getter 中不要写副作用，它可能在任意时机被调用。
4. 与 `unref` 的区别是支持 getter，入参类型允许函数时用 `toValue`。
5. 泛型按需显式声明，联合类型入参容易推导成宽泛类型。
6. 不要在渲染函数中反复调用带动画的 getter，避免重复计算。

## 反例

```ts
// 错误：在 setup 顶层求值，后续 source 变化不会更新
const value = toValue(source)
watch(value, handler) // 监听的是快照

// 错误：把 toValue 当成响应式转换，以为返回 ref
const wrapped = toValue(() => count.value)
```

## 示例

```ts
import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'

// 入参同时支持普通值、ref 与 getter
export function useFullName(first: MaybeRefOrGetter<string>, last: MaybeRefOrGetter<string>) {
  // 在 computed 内求值，依赖变化时可重新计算
  return computed(() => `${toValue(first)} ${toValue(last)}`.trim())
}

const first = ref('三')
const full = useFullName(first, () => '张')
console.log(full.value) // 张三
```
