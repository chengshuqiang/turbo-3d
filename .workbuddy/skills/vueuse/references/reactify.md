---
skill: vueuse
title: reactify
category: Reactivity 响应式
names: [reactify, reactifyObject]
summary: 把普通函数或对象方法包装成接受 ref 入参、返回响应式结果的版本
---

# `reactify` / `reactifyObject`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

把一个普通函数（或对象上的多个方法）包成"入参可以是 `ref`、返回 `computed`"的响应式版本。解决的是工具函数只想声明一次、又要在模板与 `computed` 里跟随响应式源自动重算的场景，避免到处写 `computed(() => fn(a.value, b.value))`。

## 何时使用 / 何时不用

- 用：纯函数（格式化、数值换算、价格计算）需要在模板里接受 ref 并自动重算。
- 用：把第三方工具对象的多个方法批量响应式化（`reactifyObject`）。
- 用：想统一 `computed` 包装逻辑，减少重复样板。
- 不用：函数有副作用或异步返回（请求、写库），它只适合同步纯函数，异步改用 `computedAsync`。
- 不用：只有一两处调用，直接写 `computed` 更直白、更易调试。
- 不用：需要缓存或节流的结果，改用 `useMemoize` / `refDebounced`。

## 签名与返回值

```ts
const reactiveFn = reactify(fn)
const reactiveObj = reactifyObject(obj, options?)
```

| 参数 / 选项       | 类型                    | 说明与默认值                                |
| ----------------- | ----------------------- | ------------------------------------------- |
| `fn`              | `(...args: any[]) => T` | 原始纯函数，建议保持无副作用                |
| `obj`             | `object`                | 被批量包装的对象（如 `Math`、自定义工具集） |
| `options.include` | `string[]`              | 仅包装指定方法名；不传表示全部              |
| `options.exclude` | `string[]`              | 排除指定方法名                              |

`reactify(fn)` 返回一个新函数：入参传 `ref` 或普通值时都能用，返回 `ComputedRef`；传普通值也返回 `computed`，读值需要 `.value`。`reactifyObject` 返回同形状对象，每个方法都是响应式版本。选项细节以安装版本为准。

## 使用规范

1. 只包同步纯函数：内部 `await` 或写外部状态时，`computed` 无法追踪依赖，结果会停留在首次计算值。
2. 返回值是 `ComputedRef` 不是裸值，模板里直接用，JS 里必须 `.value`。
3. 不要在渲染循环里反复调用 `reactify`，会重复创建包装函数，提到模块顶部只创建一次。
4. 入参混用情况要统一：一半传 ref 一半传值虽合法，但很难看出哪些是响应式的，团队内需约定。
5. SSR 安全：纯计算函数可以在服务端执行，但不要在函数内部读 `window`，否则服务端渲染即报错。
6. 在 `setup` 外创建时，包装出的 `computed` 无法被组件自动回收，需用 `effectScope()` 管理。
7. `reactifyObject` 会包住对象上所有可枚举方法，第三方对象含内部私有方法时用 `include` 收窄。
8. 依赖较多的计算更适合直接写 `computed`，链路更清晰，也便于加调试日志。

## 反例

```ts
// 错误：在循环里 reactify，每次都新建包装
items.value.forEach((item) => {
  const f = reactify((n: number) => n * 2)
  f(ref(item.count))
})

// 错误：异步函数被 reactify，computed 拿到的是 Promise 且不会随依赖更新
const loadUser = reactify(async (id: string) => api.user(id))
```

## 示例

```ts
// utils/price.ts
import { reactify, reactifyObject } from '@vueuse/core'

const rawMultiply = (a: number, b: number) => a * b
export const multiply = reactify(rawMultiply)

export const mathReactive = reactifyObject(Math, {
  include: ['round', 'floor', 'ceil'], // 只暴露需要的纯函数
})
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { multiply } from '@/utils/price'

const price = ref(99)
const count = ref(3)

// 直接传 ref，price 或 count 变化时自动重算
const total = multiply(price, count)
</script>

<template>
  <p>合计：{{ total }}</p>
</template>
```
