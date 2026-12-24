---
skill: vue3
title: markRaw
category: 响应式：工具
names: [markRaw]
summary: 标记对象永不被响应式代理，用于第三方实例与纯数据大对象
---

# `markRaw`

> 返回目录：[index.md](../index.md)

## 用途

给对象打上跳过标记，之后即使被放入 `reactive` 或 `ref`，也不会被转换为代理。
属于响应式工具 API，是保护第三方实例、组件定义、海量静态数据的标准做法。

## 何时使用 / 何时不用

- 用：ECharts、Monaco、地图等第三方实例，代理会破坏其内部结构。
- 用：组件定义放到状态里做动态渲染时。
- 用：纯展示用的大对象（字典、静态配置），不需要任何响应式追踪。
- 不用：想控制代理深度，用 `shallowReactive` / `shallowRef`。
- 不用：需要整体替换并触发更新的数据，用 `ref`。

## 签名与返回值

```ts
markRaw<T extends object>(value: T): T
```

返回原对象本身（同一引用），并写入不可枚举的跳过标记，标记不可撤销。

| 参数 / 选项 | 类型       | 说明与默认值                   |
| ----------- | ---------- | ------------------------------ |
| `value`     | `object`   | 需要跳过的对象，原始类型无意义 |
| 返回值      | `T`        | 与入参同一引用，便于链式书写   |
| 标记        | `__v_skip` | 内部不可枚举字段，无法手动清除 |

## 使用规范

1. 必须在对象被放入响应式容器之前调用，先代理再 `markRaw` 不会解除代理。
2. 标记不可撤销，被标记对象之后永远不会响应，确认不需要追踪再使用。
3. 深拷贝或序列化后标记会丢失，从接口拿到的新数据需要重新标记。
4. 它只影响代理行为，不冻结对象，字段仍可被修改，只是不触发更新。
5. 组件定义必须标记，否则放进 `ref` 会被深度代理并触发性能警告。
6. 与 `shallowRef` 配合效果最好：外层浅响应，内层实例永不代理。

## 反例

```ts
// 错误：先代理再标记，代理已生成，标记无效
const chart = reactive({ inst: markRaw(echarts.init(el)) })
const wrapped = markRaw(reactive({})) // 仍是代理

// 错误：以为 markRaw 会冻结对象
```

## 示例

```ts
import { markRaw, ref } from 'vue'
import * as echarts from 'echarts'

interface ChartState {
  instance: echarts.ECharts | null
  option: echarts.EChartsOption
}

// 实例先 markRaw 再放入响应式容器
const state = ref<ChartState>({
  instance: null,
  option: {},
})

export function mountChart(el: HTMLElement) {
  state.value.instance = markRaw(echarts.init(el)) // 不进入代理
  state.value.instance.setOption(state.value.option)
}
```
