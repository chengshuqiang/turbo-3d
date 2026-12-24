---
skill: vue3
title: defineAsyncComponent
category: SFC 宏
names: [defineAsyncComponent]
summary: 定义异步加载的组件，配合加载态与错误兜底实现懒加载
---

# `defineAsyncComponent`

> 返回目录：[index.md](../index.md)

## 用途

把动态导入函数包装成组件，首次渲染时才真正加载代码，加载期间展示占位内容。
属于 SFC 相关 API 中的异步组件工厂，常用于路由级或重组件懒加载，减小首屏体积。

## 何时使用 / 何时不用

- 用：路由页面或体积较大的图表、编辑器组件按需加载。
- 用：低频功能（导出、打印预览）首次点击时才加载。
- 用：需要自定义加载态、错误重试与超时处理。
- 不用：首屏必需的核心组件，异步化会增加一次网络往返。
- 不用：路由层已做懒加载的页面，重复包一层没有收益。

## 签名与返回值

```ts
defineAsyncComponent(loader: () => Promise<Component>): Component
defineAsyncComponent(options: {
  loader: () => Promise<Component>;
  loadingComponent?: Component;
  errorComponent?: Component;
  delay?: number;
  timeout?: number;
  onError?: (error, retry, fail, attempts) => void;
}): Component
```

返回可直接在模板或 `h` 中使用的组件定义。

| 参数 / 选项        | 类型                                     | 说明与默认值                       |
| ------------------ | ---------------------------------------- | ---------------------------------- |
| `loader`           | `() => Promise`                          | 必须返回动态导入的 Promise         |
| `loadingComponent` | `Component`                              | 加载中展示的组件，建议配 `delay`   |
| `errorComponent`   | `Component`                              | 加载失败展示的组件                 |
| `delay`            | `number`                                 | 显示加载态前的延迟毫秒数，默认 200 |
| `timeout`          | `number`                                 | 超时时间（毫秒），超时视为失败     |
| `onError`          | `(error, retry, fail, attempts) => void` | 自定义重试逻辑                     |

## 使用规范

1. `loader` 必须写成 `() => import('./X.vue')`，直接传 `import(...)` 会在定义时立即加载。
2. 必须提供 `loadingComponent` 与 `errorComponent`，否则弱网下表现为长时间空白。
3. 重试用 `onError` 的 `retry` 并限制次数，避免无限重试放大故障。
4. `suspensible` 等选项的行为以安装版本为准，与 `Suspense` 组合时需实测。
5. 配合 `KeepAlive` 时确保组件有 `name`，否则缓存匹配失效。
6. 加载失败要在 `onError` 中上报，不要静默降级为空组件。

## 反例

```ts
// 错误：直接调用 import，定义时就开始加载，失去懒加载意义
const Heavy = defineAsyncComponent(import('./Heavy.vue'))
// 错误：没有加载态与错误态，弱网下长时间空白
const Chart = defineAsyncComponent(() => import('./Chart.vue'))
```

## 示例

```ts
import { defineAsyncComponent } from 'vue'
import LoadingBlock from './LoadingBlock.vue'
import LoadFailed from './LoadFailed.vue'

const HeavyChart = defineAsyncComponent({
  loader: () => import('./HeavyChart.vue'), // 首次渲染才加载
  loadingComponent: LoadingBlock,
  errorComponent: LoadFailed,
  delay: 200, // 200ms 内加载完成则不闪加载态
  timeout: 10_000,
  onError(error, retry, fail, attempts) {
    reportError(error)
    if (attempts <= 2)
      retry() // 最多重试两次
    else fail()
  },
})
```
