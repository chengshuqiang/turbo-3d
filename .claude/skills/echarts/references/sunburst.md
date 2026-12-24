---
skill: echarts
title: sunburst
category: 图表类型：关系 / 层级 / 地理
names: [sunburst]
summary: 用同心圆环分层展示两到三级的占比构成，点击可向下一层聚焦。
---

# `sunburst`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

旭日图：层级数据画成同心圆环，内环是父级、外环是子级，扇区角度表示该节点在父级中的占比。它把「层级结构」和「占比」合到一张图里，比饼图多一层下钻信息，比 `treemap` 更强调层级关系（同一父级的子节点在同一角度区间内）。

## 何时使用 / 何时不用

- 用：2~3 层级的构成分析（一级渠道 → 二级渠道 → 三级来源）。
- 用：需要「先看大类占比，再看大类内部结构」的叙事。
- 用：节点总数在 30~60 之间，每层扇区仍可分辨。
- 不用：层级超过 4 层，环宽被压缩到无法阅读。
- 不用：同一份数据既要面积又要下钻探索，用 `treemap`（矩形面积更易读、自带面包屑）。
- 不用：只需一级占比，用 `pie`；旭日图会引入不必要的复杂度。

## 关键配置 / API

| 配置项 / 方法     | 说明与取值                                    | 默认值或注意事项                               |
| ----------------- | --------------------------------------------- | ---------------------------------------------- |
| `data`            | 树形结构，`{ name, value, children }`         | 父节点的值若省略则由子节点求和                 |
| `radius`          | `['0%', '90%']`，内径可为 0 做实心圆          | 内径 >0 时中心空出，可叠加 `graphic` 文字      |
| `center`          | 圆心位置                                      | 需要为 `label` 预留外圈空间                    |
| `levels`          | 按层级配置 `r0`/`r`/`itemStyle`/`label`       | 用 `levels` 统一控制每层样式，避免逐节点写样式 |
| `nodeClick`       | `'rootToNode'`/`'link'`/`false`               | 默认点击自动缩放聚焦，`false` 关闭该行为       |
| `sort`            | `'desc'`/`'asc'`/`null`/回调                  | 默认 `'desc'`；`null` 保留后端顺序             |
| `highlightPolicy` | `'ancestor'`/`'descendant'`/`'self'`/`'none'` | 悬停高亮策略，默认 `'descendant'`              |
| `label.rotate`    | `'radial'`/`'tangential'`/数字                | 扇区窄时用径向排列防重叠                       |
| `minAngle`        | 最小扇区角度                                  | 极小的子项若无 `minAngle` 会消失               |

## 使用规范

1. 按需注册 `SunburstChart` + `TooltipComponent`；不需要 `GridComponent`（无直角坐标系）。
2. 容器高度确定且接近正方形；旭日图按最小边计算半径，宽扁容器会让外环被裁。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；层级数据整体替换用 `notMerge: true`，否则下钻状态会残留在旧节点上。
4. `ResizeObserver` 触发 `resize()`；`nodeClick` 缩放后容器变小可能触发再次布局，注意不要在 resize 回调里重置 `currentNode`。
5. 坑：`value` 与 `children` 同时给且不一致时，父扇区角度与子扇区总和不匹配，出现「父比子窄」的错乱，只保留一种口径。
6. 坑：`nodeClick` 默认会让用户点击后聚焦，如果业务要把点击用于别处（如跳转详情），必须设 `nodeClick: false` 并自行 `on('click')`。
7. 坑：层级过深时 `levels` 配置项数量不足以覆盖全部层级，深层会回落到默认样式，颜色可能不可辨。
8. 数据量大时关闭 `animation` 与 `animationDurationUpdate`，否则下钻会有明显延迟。

## 反例

```ts
// 错误：父节点写了 value 又与 children 求和冲突，扇区比例错乱
data: [
  {
    name: '线上',
    value: 100,
    children: [
      { name: 'A', value: 80 },
      { name: 'B', value: 60 },
    ],
  },
]
```

```ts
// 错误：业务要点击跳转，却没关 nodeClick，点击先变成缩放
series: [{ type: 'sunburst', data: tree, nodeClick: 'rootToNode' }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { SunburstChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([SunburstChart, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', formatter: '{b}: {c}' },
  series: [
    {
      type: 'sunburst',
      radius: ['18%', '92%'],
      center: ['50%', '50%'],
      sort: 'desc',
      nodeClick: false, // 交给业务自己处理点击
      minAngle: 2, // 小扇区仍可点击
      label: { rotate: 'radial', fontSize: 10, minAngle: 6 },
      levels: [
        {}, // 第 0 层（根）不显示
        {
          r0: '18%',
          r: '48%',
          label: { rotate: 0 },
          itemStyle: { borderWidth: 2, borderColor: '#fff' },
        },
        {
          r0: '50%',
          r: '72%',
          label: { align: 'right' },
          itemStyle: { borderWidth: 1, borderColor: '#fff' },
        },
        { r0: '74%', r: '92%', label: { position: 'outside', padding: 2 } },
      ],
      data: [
        {
          name: '线上',
          children: [
            { name: '搜索', value: 320 },
            { name: '推荐', value: 260 },
          ],
        },
        {
          name: '线下',
          children: [
            { name: '门店', value: 180 },
            { name: '代理', value: 120 },
          ],
        },
      ],
    },
  ],
}
```
