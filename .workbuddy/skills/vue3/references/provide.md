---
skill: vue3
title: provide
category: 组合式：组件实例
names: [provide]
summary: 在组件内向所有后代注入依赖，替代多层 props 透传
---

# `provide`

> 返回目录：[index.md](../index.md)

## 用途

在组件 `setup` 中注册一份依赖，任意深度的后代都能用 `inject` 读取。
属于组合式 API 中的依赖注入提供端，与 `inject` 配对，解决跨多层传参的问题。

## 何时使用 / 何时不用

- 用：表单容器向任意深度的表单项共享校验上下文。
- 用：主题、权限、国际化等跨层共享能力。
- 用：composable 内部封装「提供 + 使用」的完整上下文。
- 不用：只有一层父子关系，props 更直观且类型更明确。
- 不用：需要持久化、跨路由共享的全局状态，用 Pinia。

## 签名与返回值

```ts
provide<T>(key: InjectionKey<T> | string, value: T): void
```

无返回值；生效范围是当前组件及其所有后代，同 key 就近覆盖。

| 参数 / 选项 | 类型                        | 说明与默认值                       |
| ----------- | --------------------------- | ---------------------------------- |
| `key`       | `InjectionKey<T> \| string` | 推荐 `Symbol` 或 `InjectionKey<T>` |
| `value`     | `T`                         | 传 `ref`/`reactive` 才具备响应性   |
| 生效范围    | 当前组件子树                | 兄弟组件与祖先读不到               |

## 使用规范

1. 必须在 `setup` 同步执行期调用，`await` 之后注册对已创建的后代无效。
2. key 用 `Symbol('xxx')` 并集中导出，避免字符串 key 冲突。
3. 需要响应式就传 `ref`/`reactive`，传普通对象后代拿到的是静态快照。
4. 约定「提供方修改、使用方只读」，或同时提供修改方法，避免双向乱改。
5. 不要提供整个组件实例，会暴露内部实现并形成强耦合。
6. 同一 key 在更深层再次 `provide` 会覆盖，排查取值问题时先确认层级。

## 反例

```ts
// 错误：把普通对象当响应式上下文提供，后代修改后视图不更新
provide(formKey, { values: {}, errors: {} })

// 错误：在异步回调里 provide，后代组件早已创建完毕
onMounted(async () => {
  provide(themeKey, await loadTheme())
})
```

## 示例

```ts
import { provide, reactive, readonly, type InjectionKey } from 'vue'

interface FormContext {
  errors: Record<string, string>
  setError: (field: string, msg: string) => void
  clear: () => void
}

export const formKey: InjectionKey<Readonly<FormContext>> = Symbol('form')

export function useFormProvider() {
  const state = reactive<{ errors: Record<string, string> }>({ errors: {} })
  const context = {
    errors: state.errors,
    setError: (field: string, msg: string) => (state.errors[field] = msg),
    clear: () => Object.keys(state.errors).forEach((k) => delete state.errors[k]),
  }
  // 对外只读，修改统一走方法
  provide(formKey, readonly(context))
}
```
