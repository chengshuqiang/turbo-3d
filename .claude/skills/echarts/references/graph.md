---
skill: echarts
title: graph
category: 图表类型：关系 / 层级 / 地理
names: [graph]
summary: 用节点与边表达非层级的关系网络，支持力导向、圆环与自定义坐标布局。
---

# `graph`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

关系网络图：节点表示实体，边表示关系，可用于社交网络、依赖拓扑、知识图谱。节点位置可以力导向自动求解、按圆环排布，或由后端直接给出坐标。它不是层级图（父子关系请用 `tree`/`treemap`），强调的是「谁与谁相连、连接有多密」。

## 何时使用 / 何时不用

- 用：无层级的网状关系（人脉、调用链、设备拓扑），节点数几十到几百。
- 用：需要探索社区结构（聚类）、中心节点（度数高）与孤立节点。
- 用：贸易/资金等带权关系，边宽编码权重。
- 不用：父子层级明确（组织架构、目录），用 `tree`。
- 不用：层级 + 占比，用 `treemap` 或 `sunburst`。
- 不用：节点过千且需要精确布局，力导向会持续抖动，改用预计算坐标（`layout: 'none'`）或 `graphGL`。

## 关键配置 / API

| 配置项 / 方法                 | 说明与取值                         | 默认值或注意事项                              |
| ----------------------------- | ---------------------------------- | --------------------------------------------- |
| `layout`                      | `'force'`/`'circular'`/`'none'`    | `'none'` 时必须在 `data` 中给 `x`/`y`         |
| `force.repulsion`             | 节点斥力，值越大越散               | 默认约 50；节点多时需同步调大 `edgeLength`    |
| `force.edgeLength`            | 边的理想长度                       | 太短节点重叠，太长溢出画布                    |
| `force.gravity` / `friction`  | 向心引力与摩擦                     | 力导向抖动不止时增大 `friction`               |
| `force.layoutAnimation`       | 是否边布局边动画                   | 节点多时关掉可省大量 CPU                      |
| `data[].symbolSize`           | 节点大小，可回调映射度数/权重      | 必须设上限，否则巨型节点吞掉画布              |
| `categories`                  | 节点分类，配合 `legend` 着色与筛选 | 与 `data[].category` 用索引或名称对应         |
| `links[].lineStyle.curveness` | 边弯曲度                           | 双向边需要弯曲才能分开，否则重叠成一条        |
| `roam` / `draggable`          | 缩放平移 / 节点拖拽                | 大屏展示常设 `roam: true`、`draggable: false` |

## 使用规范

1. 按需注册 `GraphChart` + `TooltipComponent` + `LegendComponent`；graph 没有坐标系，不需要 `GridComponent`。
2. 容器高度确定且偏大（≥400px）；力导向布局需要空间，过小会挤成一团。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；力导向布局在后台持续计算，不销毁会一直占用 CPU。
4. `ResizeObserver` 触发 `resize()`；`resize` 后力导向会重新布局，视觉上会「跳一下」，必要时固定坐标。
5. 数据整体替换（节点/边都变）用 `notMerge: true`；只改样式用 merge，否则布局会从头重算。
6. 坑：节点超过 500 时力导向明显卡顿、长时间抖动不收敛，应改 `layout: 'circular'` 或由后端给坐标 + `layout: 'none'`。
7. 坑：`symbolSize` 直接用原始权重（如交易额）会导致少数节点巨大、其余不可见，必须做开方或对数映射并设 `max` 上限。
8. 坑：双向边不设 `curveness` 会完全重叠，看起来只有单向；自环边同样需要弯曲度。
9. 坑：`categories` 与 `data[].category` 的索引错位会让图例点击时隐错节日点，建议用分类名而非索引。

## 反例

```ts
// 错误：layout 为 none 却没给坐标，所有节点堆在原点
series: [{ type: 'graph', layout: 'none', data: [{ name: 'A' }, { name: 'B' }] }]
```

```ts
// 错误：symbolSize 直接用交易额（百万级），单节点吞掉画布
series: [
  { type: 'graph', layout: 'force', data: nodes.map((n) => ({ ...n, symbolSize: n.amount })) },
]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { GraphChart } from 'echarts/charts'
import { LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([GraphChart, LegendComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, data: ['服务', '数据库'] },
  series: [
    {
      type: 'graph',
      layout: 'force',
      roam: true,
      draggable: false, // 大屏不拖拽，避免误操作
      categories: [{ name: '服务' }, { name: '数据库' }],
      force: { repulsion: 120, edgeLength: 80, gravity: 0.08, layoutAnimation: true },
      label: { show: true, position: 'right', fontSize: 11 },
      lineStyle: { width: 1, curveness: 0.12, opacity: 0.6 }, // 双向边靠弯曲度分开
      emphasis: { focus: 'adjacency', lineStyle: { width: 2.5 } },
      data: [
        { name: '网关', category: 0, symbolSize: 34 },
        { name: '订单', category: 0, symbolSize: 28 },
        { name: '用户库', category: 1, symbolSize: 26 },
        { name: '订单库', category: 1, symbolSize: 26 },
      ],
      links: [
        { source: '网关', target: '订单', value: 320 },
        { source: '订单', target: '订单库', value: 210 },
        { source: '订单', target: '用户库', value: 180 },
      ],
    },
  ],
}
```
