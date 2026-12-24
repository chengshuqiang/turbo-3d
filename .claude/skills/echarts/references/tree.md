---
skill: echarts
title: tree
category: 图表类型：关系 / 层级 / 地理
names: [tree]
summary: 用正交或径向布局绘制父子层级树，支持逐层展开折叠，适合组织与目录。
---

# `tree`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

树图：把层级数据画成节点 + 连线的树形结构，强调「父子关系与层级深度」而不是占比。支持横向/纵向正交布局与径向布局，可交互折叠展开。组织架构、分类目录、技能树、决策路径都属于它的场景。

## 何时使用 / 何时不用

- 用：层级明确且需要展示结构（部门 → 团队 → 成员）。
- 用：节点数量多，需要默认折叠、按需展开。
- 用：需要径向布局做「中心向外」的层级展示。
- 不用：需要表达每层占比大小，用 `sunburst`/`treemap`；树图节点大小默认不代表数值。
- 不用：关系是网状而非层级，用 `graph`。
- 不用：层级 + 流量分配，用 `sankey`。

## 关键配置 / API

| 配置项 / 方法           | 说明与取值                                | 默认值或注意事项                                   |
| ----------------------- | ----------------------------------------- | -------------------------------------------------- |
| `layout`                | `'orthogonal'`（正交）/`'radial'`（径向） | 默认 `'orthogonal'`；径向适合环形组织视图          |
| `orient`                | `'LR'`/`'RL'`/`'TB'`/`'BT'`               | 默认 `'LR'`；宽容器用 `'LR'`，高容器用 `'TB'`      |
| `data`                  | 单个根节点，级联 `children`               | 只能有一个根节点，多根需自己包一层                 |
| `initialTreeDepth`      | 初始展开层数                              | 默认 `2`；层级深时必须限制，否则一屏塞满           |
| `expandAndCollapse`     | 是否允许点击折叠                          | 默认 `true`；关闭后所有节点常驻                    |
| `symbolSize` / `symbol` | 节点符号大小与形状                        | 大小不映射数值时保持统一                           |
| `edgeShape`             | `'curve'`/`'polyline'`                    | 默认 `'curve'`；正交布局下 `'polyline'` 更像目录树 |
| `label.position`        | `'top'/'bottom'/'left'/'right'`           | 与 `orient` 配合，`'LR'` 用 `'right'` 防遮挡       |
| `leaves.label`          | 单独配置叶子节点标签                      | 叶子节点数多时可只给叶子显示文字                   |
| `roam`                  | 缩放平移                                  | 大图建议开启                                       |

## 使用规范

1. 按需注册 `TreeChart` + `TooltipComponent`；树图不需要 `GridComponent`。
2. 容器高度确定；竖向树按层级铺开，节点多时高度不足会重叠，需配合 `initialTreeDepth` 折叠。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；树数据整体替换用 `notMerge: true`，否则展开状态会错乱。
4. `ResizeObserver` 触发 `resize()`；径向布局在宽扁容器里会明显偏心，需重算 `center`。
5. 坑：层级深时不设 `initialTreeDepth`，一屏铺出上百个节点，标签互相重叠，等于不可读。
6. 坑：节点 `name` 重复不会报错，但折叠/展开状态会串到同名节点上，建议用唯一 id（`name` + 路径）。
7. 坑：长文本标签在 canvas 内不会自动换行，必须用 `label.formatter` 截断并用 tooltip 展示全称。
8. 坑：`layout: 'radial'` 时 `orient` 无效，设了也不会生效，不要指望它改变方向。

## 反例

```ts
// 错误：不限制初始展开层数，6 层组织架构一屏糊成一片
series: [{ type: 'tree', data: deepTree }]
```

```ts
// 错误：data 传了数组（多个根），只有第一个根被渲染
series: [{ type: 'tree', data: [nodeA, nodeB] }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { TreeChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([TreeChart, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', formatter: '{b}' },
  series: [
    {
      type: 'tree',
      data: [
        {
          name: '技术中心',
          children: [
            { name: '前端组', children: [{ name: '基础平台' }, { name: '业务开发' }] },
            { name: '后端组', children: [{ name: '交易' }, { name: '账户' }] },
            { name: '测试组' },
          ],
        },
      ],
      layout: 'orthogonal',
      orient: 'LR',
      initialTreeDepth: 2, // 默认只展开两层，避免糊屏
      expandAndCollapse: true,
      symbol: 'circle',
      symbolSize: 8,
      edgeShape: 'polyline', // 目录树风格
      edgeForkPosition: '60%',
      label: { position: 'right', fontSize: 12, distance: 6 },
      leaves: { label: { position: 'right', fontSize: 11 } },
      roam: true,
      top: 24,
      bottom: 24,
      left: 64,
      right: 120,
    },
  ],
}
```
