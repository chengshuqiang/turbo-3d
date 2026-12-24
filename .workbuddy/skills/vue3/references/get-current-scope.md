---
skill: vue3
title: getCurrentScope
category: 响应式：工具
names: [getCurrentScope]
summary: 获取当前活动的副作用作用域，供库代码判断是否可安全注册清理
---

# `getCurrentScope`

> 返回目录：[index.md](../index.md)

## 用途

返回当前正在执行的作用域对象，可用于判断是否存在活动的组件或 `effectScope` 上下文。
属于响应式工具 API，常见于库代码中决定是否需要告警或改为手动管理清理。

## 何时使用 / 何时不用

- 用：composable 中判断是否处于有效作用域，决定能否注册 `onScopeDispose`。
- 用：插件需要在作用域外使用时给出明确警告。
- 用：调试副作用归属，确认侦听器被哪个作用域收集。
- 不用：业务组件中判断生命周期，直接用对应钩子。
- 不用：想拿组件实例，用 `getCurrentInstance`。

## 签名与返回值

```ts
getCurrentScope(): EffectScope | undefined
```

有活动作用域时返回其对象，否则返回 `undefined`；返回值可读 `active` 判断是否仍有效。

| 参数 / 选项    | 类型                       | 说明与默认值                 |
| -------------- | -------------------------- | ---------------------------- |
| 入参           | 无                         | 无参数                       |
| 返回值         | `EffectScope \| undefined` | 无活动作用域时为 `undefined` |
| `scope.active` | `boolean`                  | 作用域是否仍处于活动状态     |

## 使用规范

1. 只在同步执行期判断，`await` 之后作用域上下文已失效，结果可能为 `undefined`。
2. 结果为 `undefined` 时不代表出错，只说明当前不在组件或作用域内，需要有降级路径。
3. 不要用它替代 `onScopeDispose`，后者会自动校验并在无作用域时告警。
4. 库代码中若确实允许在作用域外调用，应返回显式的 `dispose` 函数给使用者。
5. SSR 中每个请求的渲染期都有独立作用域，不要在模块级缓存判断结果。
6. 返回值只用于判断与调试，不要长期持有作用域引用，防止阻碍回收。

## 反例

```ts
// 错误：把判断结果缓存到模块级，跨请求复用会拿到失效作用域
const scope = getCurrentScope()

// 错误：作用域外调用却假设一定存在
getCurrentScope()!.on()
```

## 示例

```ts
import { getCurrentScope, onScopeDispose, watch } from 'vue'

export function useTitle(title: string) {
  document.title = title

  // 只有在活动作用域内才能注册自动清理
  if (getCurrentScope()) {
    onScopeDispose(() => {
      document.title = '默认标题'
    })
  } else {
    console.warn('[useTitle] 在作用域外调用，需要手动恢复标题')
  }

  return { stop: () => (document.title = '默认标题') }
}
```
