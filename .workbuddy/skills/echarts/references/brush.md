---
skill: echarts
title: brush
category: option 组件：数据与交互
names: [brush]
summary: 开启框选工具，把用户圈选的数据区间交给业务做联动筛选与统计。
---

# `brush`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`brush` 提供框选交互：用户在图上拖出矩形、多边形或横向区间，ECharts 把选中的数据索引通过 `brushSelected` 事件抛出来。它把「看图」变成「筛选数据」，常用于联动多图（选中折线区间 → 刷新下方明细表）或区间统计。

## 何时使用 / 何时不用

- 用：需要按区间筛选（选时间范围、选散点簇）后联动其他图表或表格。
- 用：探索式分析，需要反复圈选查看区间统计量。
- 用：配合 `visualMap`/`dataZoom` 做「先粗筛再细看」的分析流。
- 不用：只需要缩放时间区间，用 `dataZoom`（语义更明确、移动端体验更好）。
- 不用：移动端为主的产品，拖拽框选与页面滚动手势冲突。
- 不用：无坐标系的图表（`pie`/`funnel`），框选没有可映射的坐标区间。

## 关键配置 / API

| 配置项 / 方法                          | 说明与取值                                                  | 默认值或注意事项                      |
| -------------------------------------- | ----------------------------------------------------------- | ------------------------------------- |
| `toolbox` / `brush.toolbox`            | 是否显示框选工具按钮                                        | 需同时注册 `ToolboxComponent`         |
| `brush.brushLink`                      | 联动系列：`'all'`、系列索引数组或 `'none'`                  | 必须显式指定，否则只有被框的系列响应  |
| `brush.xAxisIndex` / `yAxisIndex`      | 参与框选的轴                                                | 多 grid 时要写数组，如 `[0, 1]`       |
| `brush.brushType`                      | `'rect'`/`'polygon'`/`'lineX'`/`'lineY'`/`'clear'`          | `'lineX'` 适合时间区间筛选            |
| `brush.mode`                           | `'single'`/`'multiple'`                                     | 单选会清除上一次选区                  |
| `brush.transformable`                  | 选区是否可二次拖动调整                                      | 分析型场景建议开启                    |
| `brush.throttleType` / `throttleDelay` | 事件节流方式与间隔                                          | 默认 `'fixRate'`，100ms；重计算时调大 |
| 事件 `brushSelected`                   | 回调参数含 `batch[].selected[]`                             | 变更后触发，拿索引用 `dataIndex`      |
| 方法 `dispatchAction`                  | `{ type: 'brush', areas }` / `{ type: 'brush', areas: [] }` | 可程序化设置或清空选区                |

## 使用规范

1. 按需注册 `BrushComponent`，需要工具按钮再补 `ToolboxComponent`；漏注册时框选完全不出现。
2. 容器高度确定；框选依赖真实像素坐标，隐藏容器中无法框选。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`brushSelected` 的 handler 要能 `off`，避免重复绑定。
4. `ResizeObserver` 触发 `resize()`；resize 后已有选区会按比例保留，若业务要求清空需自己 `dispatchAction` 清除。
5. 坑：`brushLink: 'all'` 会把选区联到所有系列，包括不该响应的系列，导致明细数据被意外筛掉；应显式给索引数组。
6. 坑：`brushSelected` 在一次框选过程中可能连续触发，必须在回调里做节流或只取最后一次，否则会发起大量请求。
7. 坑：移动端拖拽与页面滚动冲突，框选体验差，需提供「区间输入框 + `dispatchAction`」的替代路径。
8. 坑：`dataZoom` 缩放过再框选时，`dataIndex` 仍是原始数据的索引，不是可视区间内的序号，联动时要按原始索引取值。

## 反例

```ts
// 错误：开了 brush 但没配 brushLink，框选后其他图不响应
brush: {
  brushType: 'rect'
}
```

```ts
// 错误：brushSelected 里直接发请求，框选过程中触发几十次
chart.on('brushSelected', (params) => fetchDetail(params.batch))
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { ScatterChart } from 'echarts/charts'
import { BrushComponent, GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([ScatterChart, GridComponent, TooltipComponent, BrushComponent, CanvasRenderer])

const chart = echarts.init(document.getElementById('chart')!)
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  grid: { left: 56, right: 24, top: 24, bottom: 40 },
  xAxis: { type: 'value', scale: true },
  yAxis: { type: 'value', scale: true },
  brush: {
    brushLink: [0], // 显式指定联动系列，别用 'all'
    xAxisIndex: 0,
    brushType: 'rect',
    mode: 'single',
    transformable: true,
    throttleType: 'debounce',
    throttleDelay: 200, // 降低事件频率
  },
  series: [{ type: 'scatter', symbolSize: 8, data: points }],
}
chart.setOption(option)

let timer: ReturnType<typeof setTimeout> | undefined
chart.on('brushSelected', (params: any) => {
  const selected = params.batch[0]?.selected[0]?.dataIndex ?? []
  clearTimeout(timer)
  timer = setTimeout(() => {
    console.log('选中数据索引', selected) // 拿原始索引去联动
  }, 200)
})
```
