---
skill: echarts
title: custom
category: 图表类型：基础（`series.type`）
names: [custom]
summary: 用 renderItem 自行绘制内置类型无法表达的图形，如甘特条、区间带、异形标记。
---

# `custom`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

自定义系列：ECharts 负责坐标系、数据映射、动画与交互，图形本身由你实现 `renderItem(params, api)` 返回。视觉形态完全自由，可以画出矩形、圆、折线、多边形、组合图元。代价是 tooltip 文案、legend、极值标记等都要自己补，因此只在内置类型确实无法表达时使用。

## 何时使用 / 何时不用

- 用：甘特图/时间区间条（起止时间决定的水平条），内置类型没有「区间」语义。
- 用：带误差带的区间图、篮球场投篮热区、流程图节点等异形图形。
- 用：需要在同一坐标系里把多个图元组合成一个数据项（如柱 + 折线 + 圆点）。
- 不用：能用 `bar`/`line`/`scatter` 表达的，一律用内置类型，交互与可访问性更完整。
- 不用：只是微调样式（圆角、渐变、图标），用 `itemStyle`/`symbol` 即可。
- 不用：纯装饰元素（水印、标注框）用 `graphic`，不必占用数据系列。

## 关键配置 / API

| 配置项 / 方法             | 说明与取值                                         | 默认值或注意事项                                      |
| ------------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| `renderItem(params, api)` | 返回 `graphic` 元素、元素数组或 `null`             | 返回 `null` 表示该数据项不绘制                        |
| `api.coord([x, y])`       | 把数据坐标转成像素坐标                             | 必须用坐标系的值，不要自己算比例                      |
| `api.size([dx, dy])`      | 把数据尺寸转成像素尺寸，返回数组                   | 用于计算矩形宽高，随缩放自动更新                      |
| `api.value(dim)`          | 取当前数据项某个维度的值（索引或维度名）           | 比直接读 `data[i]` 安全                               |
| `api.style()`             | 返回默认样式（含系列配色）                         | 可覆盖其中字段，如 `{ ...api.style(), fill: '#f00' }` |
| `dimensions`              | 维度名数组，按顺序对应 `data` 的每一位             | 与 `encode` 配合，避免按索引硬编码                    |
| `encode`                  | 声明 `x`/`y`/`x2`/`y2`/`itemName`/`tooltip` 等维度 | 不声明时 tooltip 与坐标映射都会缺省                   |
| `coordinateSystem`        | `'cartesian2d'`/`'polar'`/`'geo'`/`'none'`         | 默认 `'cartesian2d'`；`'none'` 时自己算像素           |

## 使用规范

1. 按需注册 `CustomChart` + 坐标系组件（直角坐标需 `GridComponent`），漏注册会空白且无提示。
2. 容器高度确定、`init` 前尺寸非 0；自定义图形按像素绘制，尺寸为 0 时什么都不会出现。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`renderItem` 内不要持有外部大对象，避免每帧泄漏。
4. `ResizeObserver` 触发 `resize()`；`renderItem` 会在每次 resize/缩放时重跑，必须保证是纯函数、无副作用。
5. 数据项顺序或维度变化用 `notMerge: true`；仅数值变化 merge 即可，ECharts 会做过渡动画。
6. 数据量大时用 `clip: true` 裁剪可视区外的图元，并把 `progressive` 设为合适的批大小，避免一次性创建上万个图元。
7. 坑：`renderItem` 里创建的图形元素如果不设 `id`，每次刷新都会整体重建，动画会闪；需要平滑过渡时为元素指定稳定 `id`（基于数据项 key）。
8. 坑：tooltip 默认读不到自定义图元的数值，必须写 `tooltip.formatter` 并从 `params.data` 取；
   需要高亮时还要在 `renderItem` 里读 `api.state` 或使用 `emphasis` 样式。
9. 坑：`api.coord` 只能用于已注册的坐标系；用 `coordinateSystem: 'none'` 时它不可用，需要自己按 `params.coordSys` 换算。

## 反例

```ts
// 错误：renderItem 返回 undefined，数据项被静默跳过，图面空
renderItem: (params, api) => {
  const p = api.coord([api.value(0), api.value(1)])
  // 忘了 return
}
```

```ts
// 错误：在 renderItem 里做副作用与外部依赖，缩放时反复触发
renderItem: (params, api) => {
  chart.dispatchAction({ type: 'showTip' }) // 每次重绘都调用，直接死循环
  return { type: 'rect' }
}
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { CustomChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([CustomChart, GridComponent, TooltipComponent, CanvasRenderer])

// 甘特：data 每项 = [行号, 开始时间, 结束时间, 名称]
const rows = [
  { value: [0, 1717200000000, 1717372800000, '需求'], name: '需求' },
  { value: [1, 1717286400000, 1717545600000, '开发'], name: '开发' },
]

const option: echarts.EChartsCoreOption = {
  tooltip: {
    formatter: (p: any) => `${p.data.name}: ${new Date(p.data.value[1]).toLocaleDateString()}`,
  },
  grid: { left: 72, right: 24, top: 24, bottom: 40 },
  xAxis: { type: 'time' },
  yAxis: { type: 'category', data: rows.map((r) => r.name) },
  series: [
    {
      type: 'custom',
      clip: true,
      dimensions: ['row', 'start', 'end', 'label'],
      encode: { x: [1, 2], y: 0, tooltip: [1, 2] }, // 起止时间一起映射到 x
      data: rows,
      renderItem: (params, api) => {
        const start = api.coord([api.value(1), api.value(0)])
        const end = api.coord([api.value(2), api.value(0)])
        const height = api.size([0, 1])[1] * 0.5 // 行高的一半作条高
        return {
          type: 'rect',
          shape: { x: start[0], y: start[1] - height / 2, width: end[0] - start[0], height, r: 3 },
          style: api.style(),
        }
      },
    },
  ],
}
```
