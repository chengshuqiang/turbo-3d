---
skill: vue3
title: effect / stop / pauseTracking
category: 响应式：工具
names: [effect, stop, pauseTracking, resetTracking, enableTracking]
summary: 底层副作用与依赖收集开关，仅在库与工具代码中使用，必须手动停止
---

# `effect` / `stop` / `pauseTracking` / `resetTracking` / `enableTracking`

> 返回目录：[index.md](../index.md)

## 用途

这一组是响应式系统的底层 API：

- `effect(fn)` 立即执行 `fn` 并收集依赖，之后依赖变化就重新执行，返回可传给 `stop()` 的运行器。
- `stop(runner)` 停止该副作用，常用于手动管理生命周期的场景。
- `pauseTracking()` / `resetTracking()` / `enableTracking()` 临时关闭、恢复、开启依赖收集，用于在副作用内部读取不该被追踪的值。

## 何时使用 / 何时不用

- 用：编写独立于组件的响应式工具（自定义 store、插件内核），且需要精细控制依赖收集。
- 用：副作用函数里需要读取响应式数据但不想建立依赖时，用 `pauseTracking` 包住。
- 用：排查「为什么这个副作用没触发 / 多触发了」，配合 `onTrack`、`onTrigger` 打点。
- 不用：业务代码的派生逻辑，用 `computed`、`watch`、`watchEffect`。
- 不用：需要随组件卸载自动清理的副作用，`watch` / `watchEffect` 已经做了，`effect` 不会。
- 不用：只是想在 DOM 更新后执行，用 `nextTick`。

## 签名与返回值

```ts
const runner = effect(fn, options?)
stop(runner)
pauseTracking()   // 关闭收集
resetTracking()   // 恢复到默认状态
enableTracking()  // 重新开启
```

| 参数 / 选项                     | 类型                   | 说明与默认值                                |
| ------------------------------- | ---------------------- | ------------------------------------------- |
| `fn`                            | `() => T`              | 副作用函数，默认立即执行一次                |
| `options.lazy`                  | `boolean`              | 为 `true` 时不立即执行，需手动调 `runner()` |
| `options.scheduler`             | `(job) => void`        | 自定义触发时机（如放进微任务队列去重）      |
| `options.onStop`                | `() => void`           | `stop` 时的清理回调                         |
| `options.onTrack` / `onTrigger` | `(event) => void`      | 依赖收集 / 触发时的调试钩子，开发期使用     |
| 返回值                          | `ReactiveEffectRunner` | 执行即重新求值，需交给 `stop` 释放          |

## 使用规范

1. `effect` 不绑定组件生命周期：组件卸载后副作用仍在跑，必须在 `onScopeDispose` 或 `onUnmounted` 里 `stop`，否则内存与请求都会泄漏。
2. 多个副作用用 `effectScope()` 归组，`scope.stop()` 一次性回收，比逐个 `stop` 可靠。
3. `pauseTracking` 必须与 `resetTracking` 成对出现，异常路径也要恢复；推荐 `try/finally`，否则整个后续渲染的依赖收集都会错乱。
4. `scheduler` 里做去重（同一 tick 只执行一次），否则一个 tick 内多次变更会触发多次重算。
5. `stop` 之后再执行 `runner()` 不会重新收集依赖，需要「可重启」的副作用请新建 effect。
6. `onTrack` / `onTrigger` 只用于开发期定位性能问题，生产构建里应移除。
7. 业务代码禁止用 `effect` 替代 `watch`：`watch` 帮你处理了旧值、`flush` 时机、卸载清理三件事，手写很难对齐。

## 反例

```ts
// 错误：组件里用 effect 却不 stop，组件卸载后仍在执行并占用引用
onMounted(() => {
  effect(() => {
    fetchList(query.keyword)
  })
})

// 错误：pauseTracking 后异常退出，没有恢复，后续所有依赖收集失效
pauseTracking()
doSomethingThatThrows()
resetTracking() // 永远执行不到
```

## 示例

```ts
import { effect, effectScope, pauseTracking, resetTracking, ref, onScopeDispose } from 'vue'

const keyword = ref('')
const page = ref(1)
const recentKeywords = ref<string[]>([]) // 只读展示，不应建立依赖

const scope = effectScope()

scope.run(() => {
  effect(
    () => {
      // 内部只想追踪 keyword 与 page，读 recentKeywords 时临时关闭收集
      pauseTracking()
      const history = recentKeywords.value.length
      resetTracking()

      console.log('查询', keyword.value, page.value, '历史条数', history)
    },
    {
      scheduler: (job) => queueMicrotask(job), // 同一 tick 去重
      onStop: () => console.log('副作用已停止'),
    },
  )
})

// 组件卸载或模块销毁时统一回收（effect 不随组件自动停止）
onScopeDispose(() => scope.stop())
```
