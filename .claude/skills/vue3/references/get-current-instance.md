---
skill: vue3
title: getCurrentInstance
category: 组合式：组件实例
names: [getCurrentInstance]
summary: 获取当前组件实例，仅供插件与库代码访问内部能力
---

# `getCurrentInstance`

> 返回目录：[index.md](../index.md)

## 用途

返回当前正在执行 `setup` 的组件实例，可用于访问 `proxy`、`appContext`、`attrs` 等内部能力。
属于组合式 API 中的实例访问入口，主要面向插件与库作者，业务组件应避免依赖它。

## 何时使用 / 何时不用

- 用：插件需要拿到 `appContext` 注册全局能力。
- 用：库代码需要读取 `attrs`、`slots` 的底层对象或判断实例状态。
- 用：编写需要访问渲染上下文的调试工具。
- 不用：业务组件里取 props、emit、attrs，应直接用对应宏与 `useAttrs`。
- 不用：想拿组件 `this` 调方法，优先 `defineExpose` 配合模板引用。

## 签名与返回值

```ts
getCurrentInstance(): ComponentInternalInstance | null
```

在 `setup` 同步执行期返回实例，其他时机返回 `null`；实例上常用字段有 `proxy`、`appContext`、`attrs`、`slots`。

| 参数 / 选项 | 类型                                | 说明与默认值               |
| ----------- | ----------------------------------- | -------------------------- |
| 入参        | 无                                  | 无参数                     |
| 返回值      | `ComponentInternalInstance \| null` | 非 `setup` 执行期为 `null` |
| `proxy`     | `ComponentPublicInstance \| null`   | 生产构建下可能为 `null`    |

## 使用规范

1. 只在 `setup` 同步代码中调用，`await` 之后或事件回调里返回 `null`。
2. `proxy` 在生产构建中可能为 `null`，不要依赖它做关键逻辑。
3. 它是内部实例，字段不保证跨版本稳定，升级前需回归。
4. 业务组件不要用它替代 props 与 emit，会失去类型提示与可测试性。
5. 需要跨层级共享能力时优先 `provide/inject`，而不是传实例。
6. SSR 中每个请求实例独立，不要把实例缓存在模块作用域。

## 反例

```ts
// 错误：在事件回调里获取实例，返回 null
function onClick() {
  const inst = getCurrentInstance()
  inst!.proxy!.$emit('x')
}

// 错误：用实例代理替代 props 读取
const id = getCurrentInstance()!.proxy!.$props.id
```

## 示例

```ts
import { getCurrentInstance, type Plugin } from 'vue'

// 插件中读取 appContext，注册全局能力
export const ReportPlugin: Plugin = {
  install(app) {
    const instance = getCurrentInstance()
    if (instance) {
      // 仅在库/插件场景使用内部实例
      console.debug('[plugin] install within', instance.appContext.app.version)
    }
    app.provide('report', (msg: string) => send(msg))
  },
}
```
