---
skill: echarts
title: getOption
category: 实例 API
names: [getOption, clear]
summary: 读取实例当前生效的完整配置做快照，或用 clear 清空内容但保留实例。
---

# `getOption` / `clear`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`getOption()` 返回实例当前生效的配置（含 ECharts 内部补全的默认值），常用于「保存当前视图」「导出配置给后端存档」「调试查看真实生效值」。`clear()` 清空图表内容、图例状态与交互态，但保留实例、事件绑定与容器，之后可以继续 `setOption`。

## 何时使用 / 何时不用

- 用：需要把用户当前配置（含缩放、图例开关后的状态）存档或上报。
- 用：调试时查看 ECharts 实际补全后的各项默认值。
- 用：同一容器要展示完全不同的图，且希望清掉旧状态（`clear` 比 `notMerge` 更彻底）。
- 不用：为了「重置」而 `clear` + `setOption` 全量重建——先用 `notMerge: true` 更轻。
- 不用：把 `getOption()` 的结果直接回灌 `setOption`，内部结构包含大量默认值与数组包装，容易产生冗余与错乱。
- 不用：想销毁资源（内存、canvas），应该用 `dispose()`。

## 关键配置 / API

| 方法                                          | 说明与取值                                         | 默认值或注意事项                         |
| --------------------------------------------- | -------------------------------------------------- | ---------------------------------------- |
| `chart.getOption()`                           | 返回当前生效配置对象                               | 含内部默认值，与原始传入的 option 不等价 |
| `chart.clear()`                               | 清空内容，保留实例与事件                           | 之后必须重新 `setOption` 才有图          |
| `chart.setOption(option, { notMerge: true })` | 重置式更新配置                                     | 保留实例，比 `clear` 更常用              |
| 返回值特点                                    | `series`/`xAxis` 等以数组返回                      | 回灌前要按需展开，注意结构差异           |
| 快照内容                                      | 包含用户交互后的 `dataZoom`/`legend.selected` 状态 | 这部分正是「存视图」时最有价值的信息     |

## 使用规范

1. 与组件注册无关；返回内容只反映已经注册并生效的组件，未注册的配置不会被补全。
2. 容器高度确定；`getOption` 读取的是内存中的配置，与容器尺寸无关，但 `dataZoom` 百分比状态会随容器重算。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`dispose` 后再调用 `getOption` 会抛错。
4. `resize()` 前保存的快照与 resize 后的可视区间可能不同，存视图场景应在 `resize` 之后再取。
5. 坑：`getOption()` 的返回值是内部状态的副本，包含大量默认值与数组包装，直接 `setOption(getOption())` 会引入冗余配置甚至报错。
6. 坑：`clear()` 会清掉图例开关、缩放窗口、选中态等交互状态，用户视角会「复位」，不希望丢状态时用 `setOption(notMerge)`。
7. 坑：`clear()` 不解除业务绑定的事件，事件回调仍会对之后的 `setOption` 生效，可能触发重复处理。
8. 坑：需要序列化存档时注意循环引用与函数型配置（如 `formatter` 回调）无法 JSON 化。

## 反例

```ts
// 错误：把 getOption 的返回值直接回灌，包含内部默认值与数组包装
const snapshot = chart.getOption()
chart.setOption(snapshot)
```

```ts
// 错误：只想换数据却用 clear，用户调好的缩放与图例状态全丢
chart.clear()
chart.setOption(newOption)
```

## 示例

```ts
import * as echarts from 'echarts/core'

const chart = echarts.init(document.getElementById('chart')!)
chart.setOption(option)

// 保存当前视图：含用户缩放、图例开关等交互状态
function saveView(): string {
  const current = chart.getOption() as Record<string, any>
  const view = {
    dataZoom: current.dataZoom?.map((z: any) => ({ start: z.start, end: z.end })),
    legendSelected: current.legend?.[0]?.selected ?? {},
  }
  return JSON.stringify(view) // 只挑需要的字段，避免序列化函数型配置
}

// 恢复视图：只回灌可以安全 merge 的字段
function restoreView(raw: string) {
  const view = JSON.parse(raw)
  chart.setOption({
    dataZoom: view.dataZoom,
    legend: { selected: view.legendSelected },
  })
}

// 重置配置但保留实例：优先 notMerge，而不是 clear
function resetOption() {
  chart.setOption(baseOption, { notMerge: true })
}
```
