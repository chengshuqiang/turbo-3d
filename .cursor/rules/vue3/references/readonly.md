---
skill: vue3
title: readonly
category: 响应式：核心
names: [readonly]
summary: 创建深层只读代理，读取保持响应但写入会被拦截并告警
---

# `readonly`

> 返回目录：[index.md](../index.md)

## 用途

把响应式对象包成深层只读代理，外部读取仍保持响应性，写入与删除会被拦截。
属于响应式核心 API，常用于对外暴露 store state 或共享配置，防止使用方直接改源状态。

## 何时使用 / 何时不用

- 用：store 对外暴露只读 state，修改必须走 action。
- 用：`provide` 时给出只读版本，修改权保留在提供方。
- 不用：需要真正禁止修改的安全场景，它只是开发期警告，不是访问控制。
- 不用：大对象只需顶层只读，用 `shallowReadonly` 减少代理开销。
- 不用：非响应式普通对象，包了也不会响应，`Object.freeze` 更彻底。

## 签名与返回值

```ts
readonly<T extends object>(target: T): DeepReadonly<UnwrapNestedRefs<T>>
```

返回只读代理，与源共享同一份数据；源变化时只读视图同步更新。

| 参数 / 选项 | 类型                | 说明与默认值                                      |
| ----------- | ------------------- | ------------------------------------------------- |
| `target`    | `object`            | 建议传 `reactive` 或 `ref` 包裹过的对象才保持响应 |
| 返回值      | `DeepReadonly<...>` | 类型层面所有层级变为只读                          |
| 写入行为    | 开发期告警          | 生产环境静默失败，不抛异常                        |

## 使用规范

1. 想保持响应性必须包裹已有响应式对象，包普通对象只会得到静态只读视图。
2. 只读代理共享源数据，源被修改时会同步反映，它不是快照拷贝。
3. 不要当安全边界使用，运行时只告警，无法阻止有意绕过。
4. 类型是深只读，传给需要可写类型的函数会报错，需要在边界处显式声明接口。
5. 深层代理有性能成本，大对象或高频读取场景改用 `shallowReadonly`。
6. `ref` 被只读包裹后 `.value` 也不可赋值，内部保留原始引用用于写入。

## 反例

```ts
// 错误：包裹普通对象后以为会响应
const plain = { count: 0 }
const view = readonly(plain)
plain.count++ // view.count 不会触发更新

// 错误：以为 readonly 能阻止外部修改源对象
state.count++ // 依然改得动，只读只是一层视图
```

## 示例

```ts
import { reactive, readonly } from 'vue'

interface CounterState {
  count: number
}

const state = reactive<CounterState>({ count: 0 })
// 对外只暴露只读视图，写操作集中在下面的函数里
const publicState = readonly(state)

function increment() {
  state.count += 1
}

export { publicState, increment }
// 使用方：publicState.count 只读，修改会在开发期告警
```
