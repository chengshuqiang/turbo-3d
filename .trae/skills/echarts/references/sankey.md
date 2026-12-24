---
skill: echarts
title: sankey
category: 图表类型：关系 / 层级 / 地理
names: [sankey]
summary: 用带宽编码流量，展示数据从上游到下游的多级流向与分配比例。
---

# `sankey`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

桑基图：节点按层级分列，节点之间的连线（`links`）宽度表示流量，进入节点的流量之和等于流出之和。它是展示「流量如何被逐级拆分」的标准图形，如预算分配、用户路径流转、能源流向。视觉重点是带宽比例与流失点。

## 何时使用 / 何时不用

- 用：多级流量分配（总预算 → 各部门 → 各项目），层级 2~5。
- 用：需要看「哪里流失最多」，节点间的带宽差异直观。
- 用：节点数 10~30 之间，流量守恒的数据。
- 不用：有环或有回流的图（如用户反复跳转），桑基不支持环，需先聚合或改造。
- 不用：只比较各节点总量而不关心流向，用 `bar`。
- 不用：层级 + 占比、且需要下钻，用 `treemap` 或 `sunburst`。

## 关键配置 / API

| 配置项 / 方法           | 说明与取值                                | 默认值或注意事项                            |
| ----------------------- | ----------------------------------------- | ------------------------------------------- |
| `data[].name`           | 节点名，全局唯一                          | 重名会被静默视为同一节点并合并流量          |
| `links[]`               | `{ source, target, value }`               | 两端名必须存在于 `data`，否则整条 link 丢失 |
| `nodeAlign`             | `'justify'`/`'left'`/`'right'`            | 默认 `'justify'`；`'left'` 时按最长路径对齐 |
| `nodeWidth` / `nodeGap` | 节点宽 / 节点间距（像素）                 | 节点多时减小 `nodeGap`，否则超出画布高度    |
| `orient`                | `'horizontal'`/`'vertical'`               | 竖向适合层级多、横向文字长的场景            |
| `lineStyle.color`       | `'source'`/`'target'`/`'gradient'`/具体色 | `'gradient'` 可表达流向，但会削弱色系一致性 |
| `lineStyle.curveness`   | 连线弯曲度 0~1                            | 默认 `0.5`；设 0 便于矩阵式读数             |
| `layoutIterations`      | 布局迭代次数                              | 默认 32；节点多时降低以换性能               |
| `emphasis.focus`        | `'adjacency'`/`'trajectory'`              | `'trajectory'` 只高亮整条链路，适合排查流失 |

## 使用规范

1. 按需注册 `SankeyChart` + `TooltipComponent`；桑基图不需要 `GridComponent`（无直角坐标系）。
2. 容器高度确定；节点按层级堆叠，节点数多时必须有足够高度，否则节点被压扁到无法点击。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；节点/边整体替换时用 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；`draggable: true` 时用户拖动过节点，resize 会重置布局。
5. 坑：数据中存在环（A→B→A）会导致布局失败或部分节点消失，必须先在数据层打破环（合并或截断）。
6. 坑：同一对 `source`/`target` 出现多条 link 时不会叠加，只按最后一条渲染（或以版本表现为准），需先在前端聚合 `value`。
7. 坑：节点 `name` 重名会静默合并，流量看起来「凭空变大」，命名必须唯一（可用「部门-项目」拼接）。
8. 坑：某节点流入 > 流出时，多出的流量会以视觉上的「无去向」呈现，容易被误读为图渲染错误；保证守恒或在 tooltip 说明。
9. 层级深（>5）时关掉 `animation`，否则首屏布局动画会持续很久。

## 反例

```ts
// 错误：links 的 target 未在 data 中声明，整条链路消失
data: [{ name: '总预算' }, { name: '研发' }],
links: [{ source: '总预算', target: '市场', value: 200 }]
```

```ts
// 错误：同一对节点写了两条 link，只有一条生效，流量少算
links: [
  { source: 'A', target: 'B', value: 10 },
  { source: 'A', target: 'B', value: 20 },
]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { SankeyChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([SankeyChart, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', triggerOn: 'mousemove' },
  series: [
    {
      type: 'sankey',
      left: 24,
      right: 120,
      top: 24,
      bottom: 24,
      nodeWidth: 14,
      nodeGap: 12,
      nodeAlign: 'justify',
      orient: 'horizontal',
      draggable: false,
      emphasis: { focus: 'adjacency' }, // 排查流失时改用 'trajectory'
      lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.35 },
      label: { fontSize: 11 },
      data: [
        { name: '总预算' },
        { name: '研发' },
        { name: '市场' },
        { name: '运营' },
        { name: '基础平台' },
        { name: '业务系统' },
        { name: '品牌投放' },
      ],
      links: [
        { source: '总预算', target: '研发', value: 520 },
        { source: '总预算', target: '市场', value: 300 },
        { source: '总预算', target: '运营', value: 180 },
        { source: '研发', target: '基础平台', value: 220 },
        { source: '研发', target: '业务系统', value: 300 },
        { source: '市场', target: '品牌投放', value: 300 },
      ],
    },
  ],
}
```
