---
skill: vue3
title: inject
category: 组合式：组件实例
names: [inject]
summary: 读取祖先或应用级 provide 注入的依赖，支持默认值与工厂函数
---

# `inject`

> 返回目录：[index.md](../index.md)

## 用途

从祖先组件或应用实例上读取通过 `provide` 注册的依赖，避免 props 逐层透传。
属于组合式 API 中的依赖注入读取端，与 `provide` 配对使用，常用于主题、i18n、表单上下文。

## 何时使用 / 何时不用

- 用：跨多层组件共享上下文（表单、主题、权限）。
- 用：读取插件通过 `app.provide` 注入的服务。
- 用：composable 内部消费调用方注入的依赖。
- 不用：只在父子之间传数据，用 props 更直观。
- 不用：全局共享且需持久化的业务数据，用 Pinia。

## 签名与返回值

```ts
inject<T>(key: InjectionKey<T> | string): T | undefined
inject<T>(key: InjectionKey<T> | string, defaultValue: T): T
inject<T>(key: InjectionKey<T> | string, factory: () => T, treatDefaultAsFactory: true): T
```

命中时返回注入值；未命中且给了默认值则返回默认值，否则返回 `undefined` 并在开发期告警。

| 参数 / 选项        | 类型                        | 说明与默认值                     |
| ------------------ | --------------------------- | -------------------------------- |
| `key`              | `InjectionKey<T> \| string` | 必须与 `provide` 的 key 完全一致 |
| `defaultValue`     | `T`                         | 未命中时的回退值                 |
| `factory` + `true` | `() => T`                   | 默认值需要每次新建时使用         |

## 使用规范

1. `inject` 只能在 `setup` 同步阶段调用，`await` 之后或事件回调中返回值不可靠。
2. 未命中时返回 `undefined`，必须给默认值或显式断言并抛错，避免运行期空指针。
3. key 用 `Symbol` 或 `InjectionKey<T>` 并集中导出，字符串 key 容易冲突。
4. 注入的是对象时约定只读，修改应回调提供方的方法，避免隐式耦合。
5. 需要响应性，提供方必须注入 `ref` 或 `reactive`，普通对象是静态快照。
6. 默认值需要每次新建实例时用工厂形式，否则多个组件共享同一个对象。
7. 在组件树之外使用需 `app.runWithContext` 包裹，否则取不到应用级注入。

## 反例

```ts
// 错误：不给默认值直接断言，未提供时运行期报错
const theme = inject('theme') as Theme

// 错误：await 之后才 inject，上下文已失效
const api = await load()
const service = inject(apiKey)
```

## 示例

```ts
import { inject, ref, type InjectionKey, type Ref } from 'vue'

export interface User {
  id: string
  name: string
}
export const userKey: InjectionKey<Ref<User>> = Symbol('user')

// 未命中时给默认值，避免下游判空
const emptyUser = ref<User>({ id: '', name: '' })
const user = inject(userKey, emptyUser)

// 需要明确失败时显式抛错，而不是静默返回 undefined
export function useRequiredUser() {
  const current = inject(userKey)
  if (!current) throw new Error('[useRequiredUser] 缺少 userKey 注入')
  return current
}
```
