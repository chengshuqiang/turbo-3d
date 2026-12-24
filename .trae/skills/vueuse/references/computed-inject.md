---
skill: vueuse
title: computedInject
category: Reactivity 响应式
names: [computedInject]
summary: 在 inject 的基础上派生计算值，注入源变化时自动重算，并支持默认实现
---

# `computedInject`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

`computedInject(key)` 等价于 `computed(() => inject(key))`，但写法更短且对未提供的注入有明确处理：返回值是 `ComputedRef`，上游 provider 更新时自动重算。用于消费方只需要"派生后的注入值"（如把注入的配置对象转成某个字段）而不想自己包 `computed`。

## 何时使用 / 何时不用

- 用：注入的是 ref 或响应式对象，消费方需要派生值。
- 用：需要注入一个"可被 override"的能力（默认实现 + 上层替换）。
- 用：需要在同一处既注入又转换类型。
- 不用：只需要原样使用注入值，直接 `inject()` 即可。
- 不用：需要往注入里写值，用 `provideLocal` / 显式 `provide` 管理。
- 不用：只是传递静态配置，`inject` + 常量更直观。

## 签名与返回值

```ts
const value = computedInject(key)
const value2 = computedInject(key, (raw) => transform(raw))
```

| 参数 / 选项    | 类型              | 说明与默认值                                   |
| -------------- | ----------------- | ---------------------------------------------- |
| `key`          | `InjectionKey<T>` | 注入键，建议用 `Symbol` 或 `InjectionKey` 类型 |
| `defaultValue` | `T \| (() => T)`  | 未提供时的兜底值或工厂函数                     |
| 返回类型       | `ComputedRef<T>`  | 只读派生值，源变化自动重算                     |

返回 `ComputedRef<T>`，只读；随组件卸载自动失效。

## 使用规范

1. 必须在 `setup` 同步执行，放在 `await` 之后会丢失当前实例上下文，注入返回 `undefined`。
2. 未提供且没有默认值时返回 `undefined`，消费前判空，不要假设一定有值。
3. 注入键要用 `Symbol` 或带类型的 `InjectionKey`，字符串键容易冲突且无类型提示。
4. 返回的是只读 `ComputedRef`，需要修改请注入一个包含方法的对象（如 `{ state, setState }`）。
5. 上游 `provide` 的若是普通值（非 ref），派生结果不会随其变化而更新。
6. 跨组件层级较深时，注入失败很难定位，建议在 `defaultValue` 里抛错或用开发期断言。
7. SSR 安全：注入本身依赖组件树，服务端渲染同样会执行；不要在 `defaultValue` 工厂里访问浏览器 API。
8. 不要用注入替代 props：只在确实跨多层级、且不便逐层透传时使用。

## 反例

```ts
// 错误：await 之后才调用，实例上下文已丢失
async function init() {
  await nextTick()
  const cfg = computedInject(ConfigKey) // 拿不到值
}

// 错误：字符串键，容易被其它库的同名 provide 覆盖
const v = computedInject('config')
```

## 示例

```ts
// keys.ts —— 集中定义注入键与类型
import type { InjectionKey } from 'vue'

export interface ThemeContext {
  mode: Ref<'light' | 'dark'>
  setMode: (m: 'light' | 'dark') => void
}

export const themeKey: InjectionKey<ThemeContext> = Symbol('theme')
```

```vue
<script setup lang="ts">
import { computedInject, provideLocal } from '@vueuse/core'
import { computed, ref } from 'vue'
import { themeKey } from './keys'

// 顶层提供（SSR 安全：不污染全局）
const mode = ref<'light' | 'dark'>('light')
provideLocal(themeKey, {
  mode,
  setMode: (m) => {
    mode.value = m
  },
})

// 消费方：注入后直接派生，源变化自动重算
const isDark = computedInject(themeKey)
const label = computed(() => (isDark.value?.mode.value === 'dark' ? '深色' : '浅色'))
</script>

<template>
  <span>{{ label }}</span>
</template>
```
