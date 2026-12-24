---
skill: echarts
title: setOption(option, opts)
category: 实例 API
names: [setOption(option, opts)]
summary: 更新配置与数据：notMerge 整体重建、replaceMerge 定向替换、lazyUpdate 延迟刷新。
---

# `setOption(option, opts)`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`setOption` 是往实例里写配置的唯一入口：首次调用完成初始化渲染，后续调用按 `opts` 的策略做增量合并或整体替换。它适合「配置基本稳定、数据与少量样式频繁变化」的形态——同一个容器反复灌入新数据，图表平滑过渡到新状态。

## 何时使用 / 何时不用

- 用：数据刷新、系列增减、样式微调，绝大多数更新都走 `setOption`。
- 用：系列结构或数量变化时配 `{ notMerge: true }` 整体重置，避免旧系列残留。
- 用：只替换某一类组件（如 `series`）而保留其余配置时用 `{ replaceMerge: ['series'] }`。
- 用：高频刷新（秒级、逐点）配 `{ lazyUpdate: true }` 合并到下一帧渲染。
- 不用：只需在尾部追加数据点，用 `appendData` 开销更低。
- 不用：需要重置交互态且要保留实例，优先 `setOption(notMerge)` 而不是 `clear()` 后再灌一次。

## 关键配置 / API

| 配置项 / 方法              | 说明与取值                                        | 默认值或注意事项                                 |
| -------------------------- | ------------------------------------------------- | ------------------------------------------------ |
| `setOption(option, opts?)` | 写入配置，首次调用即渲染                          | `opts` 省略时按默认合并策略处理                  |
| `opts.notMerge`            | `true` 丢弃旧 option 完全重建                     | 默认 `false`；开启后省略的配置会被重置           |
| `opts.replaceMerge`        | 数组，指定要整体替换的组件主类型，如 `['series']` | 与 `notMerge` 互斥使用；可用类型名以安装版本为准 |
| `opts.lazyUpdate`          | `true` 延迟到下一帧统一刷新                       | 默认 `false`；适合高频调用，读取结果会滞后       |
| `opts.silent`              | 是否不触发事件                                    | 旧版本参数，是否仍生效以安装版本为准             |
| `chart.getOption()`        | 读回当前生效配置                                  | 含内部默认值，不宜直接回灌                       |
| `chart.resize()`           | 容器尺寸变化后调用                                | 不传参数则读取容器实际尺寸                       |

## 使用规范

1. 按需 `echarts.use([...])` 注册图表与组件，且必须在任何 `init`/`setOption` 之前完成，漏注册时 `setOption` 不报错但图不出来。
2. 容器必须有确定高度（显式 `height` 或父级撑开），并用 `ResizeObserver` 触发 `resize()`；`init` 时容器高为 0 会让画布尺寸为 0，只监听 `window.onresize` 会漏掉侧边栏收起等容器自身变化。
3. 实例存在 `shallowRef`/`useRef`，卸载时 `dispose()`；`dispose` 后再调用 `setOption` 会抛错。
4. 主题需先 `echarts.registerTheme('name', theme)` 再 `init(dom, 'name')`；运行中换主题只能 `dispose()` 后重建实例。
5. 坑：默认 `notMerge: false` 只做深合并，删掉的系列会一直残留、`data` 变短后旧点仍在；系列数量变化时必须 `notMerge` 或 `replaceMerge: ['series']`。
6. 坑：开 `notMerge: true` 后只传增量片段，未传的 `title`/`grid`/`legend` 会被重置为默认值，必须传完整 option。
7. 坑：`setOption` 是异步渲染，紧跟其后读 `getOption` 的布局值或调 `convertToPixel` 可能拿到旧结果；需在 `finished` 事件或 `requestAnimationFrame` 之后读取。
8. 坑：高频刷新时全量 `setOption` 叠加动画会掉帧，应设 `animation: false`、`lazyUpdate: true`，大数据再配 `large: true` 与 `sampling: 'lttb'`。

## 反例

```ts
// 错误：系列从 3 个减到 1 个，默认合并让后两条旧系列仍留在图上
chart.setOption({ series: [{ type: 'line', data: next }] })
```

```ts
// 错误：notMerge 下只传 data，标题、图例、grid 布局全被重置
chart.setOption({ series: [{ type: 'bar', data: next }] }, { notMerge: true })
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, LegendComponent, CanvasRenderer])

const chart = echarts.init(document.getElementById('chart')!)
const baseOption: echarts.EChartsCoreOption = {
  grid: { left: 48, right: 16, top: 24, bottom: 32 },
  legend: {}, // 不写死 data，系列变化时无需同步
  xAxis: { type: 'category', data: ['一月', '二月', '三月'] },
  yAxis: { type: 'value' },
  series: [
    { name: '线上', type: 'bar', data: [12, 18, 25] },
    { name: '线下', type: 'bar', data: [8, 11, 15] },
  ],
}
chart.setOption(baseOption)

// 只换数据：默认合并，保留过渡动画
chart.setOption({ series: [{ data: [20, 24, 30] }, { data: [6, 9, 12] }] })
// 系列数量变化：replaceMerge 只替换 series，其余配置原样保留
chart.setOption(
  { series: [{ name: '合计', type: 'bar', data: [32, 42, 55] }] },
  { replaceMerge: ['series'] },
)
export function destroy() {
  chart.dispose()
} // 卸载时释放画布与事件
```
