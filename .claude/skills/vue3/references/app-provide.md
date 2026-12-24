---
skill: vue3
title: app.provide
category: 全局 API
names: [app.provide]
summary: 在应用实例级提供依赖，所有组件都能 inject 取到该值
---

# `app.provide`

> 返回目录：[index.md](../index.md)

## 用途

在应用实例上注册一份依赖，所有后代组件都能通过 `inject` 取到，无需逐层透传 props。
属于全局 API 中的应用级依赖注入，是插件向业务组件注入服务的标准手段。

## 何时使用 / 何时不用

- 用：插件注入全局服务，如 i18n 实例、router 实例。
- 用：主题、当前用户、上报器这类全应用唯一的只读依赖。
- 用：需要在组件树之外也能取到的上下文，配合 `app.runWithContext`。
- 不用：只在局部子树共享的状态，用组件内 `provide/inject` 缩小作用域。
- 不用：需要持久化并跨页面共享的数据，用 Pinia 更可控。

## 签名与返回值

```ts
app.provide<T>(key: InjectionKey<T> | string, value: T): this
```

返回 app 实例可链式调用；无 getter，读取一律走 `inject(key)`。

| 参数 / 选项 | 类型                        | 说明与默认值                                         |
| ----------- | --------------------------- | ---------------------------------------------------- |
| `key`       | `InjectionKey<T> \| string` | 推荐 `Symbol` 或 `InjectionKey<T>`，字符串易冲突     |
| `value`     | `T`                         | 传 `ref`/`reactive` 才具备响应性，普通对象是静态快照 |
| 返回值      | `this`                      | 应用实例自身                                         |

## 使用规范

1. 必须在 `app.mount()` 之前调用，挂载后注入对已创建实例不可见。
2. key 用 `Symbol('xxx')` 并集中导出，禁止多处重复写同名字符串。
3. 值本身不会被代理，需要响应式就显式传 `ref` 或 `reactive`。
4. 注入可变对象时约定只由提供方修改，使用方只读，避免隐式耦合。
5. 组件内 `inject` 同名 key 会遮蔽应用级注入，排查时先确认层级来源。
6. SSR 每次 `createSSRApp` 后都要重新 provide，禁止跨请求共享请求上下文。

## 反例

```ts
// 错误：mount 之后才 provide，首屏组件永远取不到
const app = createApp(App)
app.mount('#app')
app.provide(themeKey, theme)
// 错误：传入普通对象，修改后视图不更新
app.provide(userKey, { name: 'a' }) // 应传 reactive(user) 或 ref(user)
```

## 示例

```ts
// keys.ts：集中导出注入键，保证类型与唯一性
import type { InjectionKey, Ref } from 'vue'

export interface User {
  id: string
  name: string
}
export const userKey: InjectionKey<Ref<User>> = Symbol('user')

// main.ts
import { createApp, ref } from 'vue'
import { userKey, type User } from './keys'

const app = createApp(App)
const currentUser = ref<User>({ id: '1', name: '张三' })

// 通过 ref 提供，使用方改 .value 才能触发更新
app.provide(userKey, currentUser)
app.mount('#app')
```
