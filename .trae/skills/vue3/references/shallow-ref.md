---
skill: vue3
title: shallowRef
category: 响应式：核心
names: [shallowRef]
summary: 只对 .value 整体赋值做响应的引用，内部变化不触发更新
---

# `shallowRef`

> 返回目录：[index.md](../index.md)

## 用途

创建浅层响应式引用，只有给 `.value` 重新赋值时才触发更新，内部属性变化不被追踪。
属于响应式核心 API，专为第三方实例、大数组、大对象准备，避免深度代理的性能与兼容问题。

## 何时使用 / 何时不用

- 用：存放 ECharts、Monaco、地图等第三方实例，深度代理会破坏其内部结构。
- 用：超大数组或只整体替换的数据集，如一次性加载的全量字典。
- 用：类实例、`Map`/`Set` 结构体，内部变更由实例自身管理。
- 不用：表单对象或需逐字段更新的数据，用 `ref` 或 `reactive`。
- 不用：需要监听内部变化驱动渲染的场景，改用深层响应式或手动 `triggerRef`。

## 签名与返回值

```ts
shallowRef<T>(value: T): ShallowRef<T>
```

返回只追踪 `.value` 的引用；内部对象保持原始引用，不做深层代理。

| 参数 / 选项 | 类型                     | 说明与默认值                |
| ----------- | ------------------------ | --------------------------- |
| `value`     | `T`                      | 任意值，内部不会被代理      |
| 返回值      | `ShallowRef<T>`          | `.value` 整体赋值时触发更新 |
| 手动触发    | `triggerRef(shallowRef)` | 内部变更后需刷新视图时调用  |

## 使用规范

1. 只有 `.value = 新值` 才更新视图，`list.value.push(x)`、`obj.value.a = 1` 都不会触发。
2. 内部变更后确需刷新时调用 `triggerRef`，不要改成深层 `ref` 硬扛。
3. 需要整体替换时构造新对象或新数组，让引用变化，这是推荐用法。
4. 存放第三方实例时同时用 `markRaw` 标记，避免被其他响应式容器二次代理。
5. 模板读取内部属性是普通非响应式读取，视图不会自动跟随，需自行保证刷新时机。
6. SSR 中第三方实例只能置 `null`，在 `onMounted` 之后再赋值，保证两端初始值一致。

## 反例

```ts
// 错误：push 不会触发更新，列表视图保持空白
const list = shallowRef<string[]>([])
list.value.push('a')

// 错误：修改内部属性不触发渲染
const config = shallowRef({ size: 10 })
config.value.size = 20 // 需 triggerRef 或整体替换
```

## 示例

```ts
import { markRaw, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import * as echarts from 'echarts'

// 实例用 shallowRef + markRaw，避免被深度代理
const chart = shallowRef<echarts.ECharts | null>(null)
const option = shallowRef<echarts.EChartsOption>({ series: [] })
const el = useTemplateRef<HTMLDivElement>('box')

onMounted(() => {
  chart.value = markRaw(echarts.init(el.value!))
  chart.value.setOption(option.value)
})

function updateSeries(data: number[]) {
  // 整体替换数据，引用变化才会触发更新
  option.value = { series: [{ type: 'line', data }] }
  chart.value?.setOption(option.value, true)
}

onBeforeUnmount(() => chart.value?.dispose())
```
