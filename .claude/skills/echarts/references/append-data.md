---
skill: echarts
title: appendData
category: 实例 API
names: [appendData]
summary: 向已渲染的系列增量追加数据，避免全量 setOption，用于流式监控与日志大屏。
---

# `appendData`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`appendData({ seriesIndex, data })` 把新数据追加到已有系列尾部，不重建整个图表。它是为「持续到来的数据」设计的低开销通道：监控大屏每来一个点就追加一次，比每帧 `setOption` 全量重绘便宜得多。代价是追加过程受限——不支持同时修改配置，坐标轴范围也不会自动扩展。

## 何时使用 / 何时不用

- 用：监控/日志大屏，数据按秒或按条持续到来，只需追加不需重排。
- 用：首次 `setOption` 已经画了大量历史数据，后续只做尾部追加。
- 用：配合 `dataZoom` 固定在末尾窗口，形成滚动效果。
- 不用：需要按维度重排、过滤或聚合（`transform`），用 `setOption`。
- 不用：系列结构变化（增删系列、改 `stack`），用 `notMerge`。
- 不用：数据量不大且刷新频率低，直接 `setOption` 更简单可控。

## 关键配置 / API

| 方法                                   | 说明与取值                   | 默认值或注意事项                     |
| -------------------------------------- | ---------------------------- | ------------------------------------ |
| `appendData({ seriesIndex, data })`    | 指定系列索引与追加的数据数组 | `seriesIndex` 必填，多系列需分别调用 |
| `seriesIndex`                          | 目标系列索引                 | 用 `seriesId` 的写法以安装版本为准   |
| 系列支持范围                           | 仅部分系列类型支持增量渲染   | 以安装版本为准，接入前先验证         |
| `setOption(..., { lazyUpdate: true })` | 高频更新时的替代方案         | 与 `appendData` 二选一，不要混用     |
| `dataZoom.start/end`                   | 控制可视窗口始终跟随末尾     | 追加后不会自动滚动，需自己维持窗口   |
| `animation: false`                     | 关闭动画降低开销             | 流式场景建议关闭                     |

## 使用规范

1. 按需注册与目标系列对应的图表模块；`appendData` 不是组件，不需要额外注册，但系列类型必须已支持增量。
2. 容器高度确定；流式大屏常由 flex 撑开，`init` 前务必确认 `clientHeight > 0`。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；同时清掉驱动追加的定时器/WebSocket 订阅，否则回调会访问已销毁实例。
4. 用 `ResizeObserver` 触发 `resize()`；流式追加与 resize 无关，但窗口变化后可视区间需要重新计算。
5. 坑：`appendData` 期间调用 `setOption` 改配置，可能出现「配置生效但追加数据丢失」或反之，二者不要交错使用。
6. 坑：追加不会扩展坐标轴范围，轴会停在首次 `setOption` 的范围内，新点直接被裁掉；应显式设置 `max` 或在必要时 `setOption` 调整。
7. 坑：只有部分系列类型支持增量（以安装版本为准），不支持的类型上调用不会报错但数据不出现，接入前必须做一次冒烟验证。
8. 坑：长期追加会让内存里的数据无限增长，必须配合「保留最近 N 条」的裁剪策略，否则页面几小时后卡死。

## 反例

```ts
// 错误：追加后不维护坐标轴，新数据落在轴范围外，图上看不到
chart.setOption({ xAxis: { type: 'category', data: ['1'] }, series: [...], });
chart.appendData({ seriesIndex: 0, data: [['2', 10]] });   // 轴范围仍是 ['1']
```

```ts
// 错误：组件卸载后定时器仍在调用 appendData
setInterval(() => chart.appendData({ seriesIndex: 0, data: [next()] }), 1000)
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

const chart = echarts.init(document.getElementById('chart')!)
const MAX = 200 // 只保留最近 200 条，防内存无限增长
let seq = 0

chart.setOption({
  tooltip: { trigger: 'axis' },
  grid: { left: 48, right: 16, top: 24, bottom: 32 },
  xAxis: { type: 'value', min: 0, max: MAX }, // 固定量程，避免追加后被裁掉
  yAxis: { type: 'value', scale: true },
  series: [{ type: 'line', showSymbol: false, animation: false, sampling: 'lttb', data: [] }],
})

const timer = setInterval(() => {
  seq += 1
  // 增量追加：不重建图表，开销远低于全量 setOption
  chart.appendData({ seriesIndex: 0, data: [[seq, 40 + Math.random() * 20]] })
}, 1000)

// 卸载：先停订阅/定时器，再销毁实例
function destroy() {
  clearInterval(timer)
  chart.dispose()
}
```
