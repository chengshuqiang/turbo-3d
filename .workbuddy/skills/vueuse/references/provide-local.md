---
skill: vueuse
title: provideLocal
category: State 状态
names: [provideLocal, injectLocal]
summary: 只在当前应用实例内生效的 provide/inject，避免 SSR 多请求之间相互污染
---

# `provideLocal` / `injectLocal`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

与 Vue 原生 `provide` / `inject` 用法一致，但注入表绑定在当前应用实例上，而不是模块级共享。解决 SSR 场景下"多个请求共用一个注入表导致数据串号"的问题，也适合在插件、库代码里做就近注入而不污染全局。

## 何时使用 / 何时不用

- 用：SSR 应用中需要在组件树里注入请求级数据（用户、租户）。
- 用：需要在 composable / 插件里提供能力，且要保证多实例隔离。
- 用：需要"就近覆盖"：子树可覆盖上层的实现。
- 不用：只在客户端运行的普通 SPA，原生 `provide` / `inject` 已经足够。
- 不用：全局单例状态，用 `createGlobalState` 或 Pinia。
- 不用：父子传数据，用 props。

## 签名与返回值

```ts
provideLocal(key, value)
const value = injectLocal(key, defaultValue)
```

| 参数 / 选项             | 类型                        | 说明与默认值                                   |
| ----------------------- | --------------------------- | ---------------------------------------------- |
| `key`                   | `string \| InjectionKey<T>` | 注入键，推荐 `Symbol` + `InjectionKey` 类型    |
| `value`                 | `T`                         | 提供的值，可以是 ref 或包含方法的对象          |
| `defaultValue`          | `T \| (() => T)`            | 注入不存在时的兜底值或工厂                     |
| `treatDefaultAsFactory` | `boolean`                   | 默认值是否为工厂函数（以安装版本参数顺序为准） |

`provideLocal` 无返回值；`injectLocal` 返回注入值或默认值，未提供且无默认时返回 `undefined`。

## 使用规范

1. 两者都必须在 `setup` 同步阶段调用，`await` 之后调用会丢失实例上下文。
2. `provideLocal` 只能向下生效，兄弟组件与父级拿不到，需要共享时提升到共同祖先。
3. 注入键用 `Symbol`，字符串键容易与第三方库冲突且无类型检查。
4. 提供 ref 时注意：解构会丢失响应性，要么整体传对象，要么在消费端 `toRef` 保持引用。
5. 需要子级能修改时，提供"状态 + 修改方法"的对象，而不是只提供只读值。
6. 与原生 `provide` 混用同一 key 时行为容易混淆，一个项目内只选一种约定。
7. SSR 安全：这正是它的主要价值；但仍需保证服务端与客户端提供的数据一致，否则水合会不一致。
8. 组件卸载后注入值仍被引用会延迟回收，避免注入大对象或 DOM 引用。

## 反例

```ts
// 错误：在 await 之后 provide，实例上下文已丢失
async function setupPlugin() {
  const cfg = await loadConfig()
  provideLocal(ConfigKey, cfg) // 不生效
}

// 错误：只提供 ref 又在消费端解构，响应性丢失
const { theme } = injectLocal(ThemeKey) // theme 变成静态值
```

## 示例

```ts
// plugins/theme.ts —— 请求级隔离的主题上下文
import type { InjectionKey, Ref } from 'vue'
import { provideLocal } from '@vueuse/core'
import { ref } from 'vue'

export interface ThemeCtx {
  mode: Ref<'light' | 'dark'>
  toggle: () => void
}

export const themeKey: InjectionKey<ThemeCtx> = Symbol('theme')

export function provideTheme(initial: 'light' | 'dark' = 'light') {
  const mode = ref<'light' | 'dark'>(initial)
  provideLocal(themeKey, {
    mode,
    toggle: () => {
      mode.value = mode.value === 'light' ? 'dark' : 'light'
    },
  })
}
```

```vue
<script setup lang="ts">
import { injectLocal } from '@vueuse/core'
import { ref } from 'vue'
import { themeKey } from '@/plugins/theme'

// 拿不到时给出兜底，避免下层组件崩溃
const theme = injectLocal(themeKey, {
  mode: ref('light'),
  toggle: () => {},
})
</script>

<template>
  <button @click="theme.toggle()">当前：{{ theme.mode.value }}</button>
</template>
```
