---
skill: echarts
title: treemap
category: 图表类型：关系 / 层级 / 地理
names: [treemap]
summary: 用嵌套矩形的面积表达层级数据的占比与空间占用，支持逐层下钻。
---

# `treemap`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

矩形树图：把层级数据铺满一个矩形区域，父级是一个大矩形，子级把父级面积按数值切分。面积即数值，因此它比饼图能容纳更多节点，也比 `sunburst` 更适合「同一层里挑出占比最大项」的任务。适合展示磁盘占用、预算分配、类目销售额结构。

## 何时使用 / 何时不用

- 用：层级 + 占比，节点数量多（几十到上百），需要一眼看出最大项。
- 用：需要下钻（`leafDepth` + 面包屑）逐层查看结构。
- 用：容器是不规则或窄长区域，矩形能高效铺满空间。
- 不用：需要展示趋势或时间演变，矩形树图没有时间维度。
- 不用：只需一级占比且项数少（≤8），用 `pie` 更直观。
- 不用：强调父子层级的方向感，用 `tree` 或 `sunburst`。

## 关键配置 / API

| 配置项 / 方法                        | 说明与取值                                             | 默认值或注意事项                                 |
| ------------------------------------ | ------------------------------------------------------ | ------------------------------------------------ |
| `data`                               | 树形结构 `{ name, value, children }`                   | 有 `children` 的父级 `value` 可省略，由子级求和  |
| `leafDepth`                          | 初始展示到第几层，其余折叠                             | 不设时展示全部层级，节点多会过密                 |
| `levels`                             | 按层级配置 `itemStyle`/`colorSaturation`/`borderWidth` | 层级样式统一在 `levels` 中写，避免逐项设置       |
| `visibleMin`                         | 小于该面积（像素）的节点不渲染                         | 默认 10；太小会渲染上千个矩形拖慢渲染            |
| `breadcrumb.show`                    | 下钻面包屑                                             | 下钻场景必须开启，否则无法回退                   |
| `roam`                               | 缩放平移                                               | `false` 时下钻依赖点击，`true` 可拖拽查看        |
| `nodeClick`                          | `'zoomToNode'`/`'link'`/`false`                        | 默认点击缩放聚焦                                 |
| `colorSaturation` / `colorMappingBy` | 同层颜色深浅映射                                       | 同级内用明度区分大小，跨层用色相区分             |
| `upperLabel.show`                    | 父级标题（在色块顶部）                                 | 层级多时用于标识父级，需预留 `upperLabel.height` |

## 使用规范

1. 按需注册 `TreemapChart` + `TooltipComponent`；不需要 `GridComponent`。
2. 容器高度确定；矩形树图对容器面积敏感，过小时深层节点会因 `visibleMin` 被整体过滤。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；数据整体替换用 `notMerge: true`，否则下钻层级会残留。
4. `ResizeObserver` 触发 `resize()`；resize 会重算所有矩形，频繁触发时加节流（如 `requestAnimationFrame`）。
5. 坑：数值差距悬殊时小项被压成几像素，既看不清也点不到；配 `breadcrumb` 下钻或按类目先聚合。
6. 坑：`visibleMin` 设得过小（如 1）会让上万节点全部渲染，首屏卡顿；适中值配合下钻更稳。
7. 坑：父级既写 `value` 又有 `children` 且二者不一致时，父块面积与子块面积拼不上，出现留白或溢出。
8. 坑：`levels` 数组长度不足时深层节点回落到默认样式，颜色随机，需按最大层级数补齐配置。

## 反例

```ts
// 错误：父级 value 与 children 求和冲突，子块拼不满父块
data: [
  {
    name: '线上',
    value: 100,
    children: [
      { name: 'A', value: 30 },
      { name: 'B', value: 40 },
    ],
  },
]
```

```ts
// 错误：不设 leafDepth，三层上百节点一次展开，小项全被 visibleMin 过滤
series: [{ type: 'treemap', data: bigTree, visibleMin: 1 }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { TreemapChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([TreemapChart, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { formatter: (p: any) => `${p.name}: ${p.value}` },
  series: [
    {
      type: 'treemap',
      left: 8,
      right: 8,
      top: 8,
      bottom: 8,
      leafDepth: 2, // 默认只展开两层，其余点击下钻
      visibleMin: 24, // 过滤过小矩形，避免渲染上千节点
      roam: false,
      nodeClick: 'zoomToNode',
      breadcrumb: { show: true, bottom: 4, height: 20 }, // 下钻必须能回退
      upperLabel: { show: true, height: 20, fontSize: 11 },
      itemStyle: { borderColor: '#fff', borderWidth: 2, gapWidth: 2 },
      levels: [
        { itemStyle: { borderWidth: 0, gapWidth: 4 } },
        { itemStyle: { borderWidth: 1, gapWidth: 2 }, colorSaturation: [0.35, 0.6] },
        { itemStyle: { borderWidth: 1, gapWidth: 1 }, colorSaturation: [0.3, 0.5] },
      ],
      data: [
        {
          name: '线上',
          children: [
            { name: '搜索', value: 320 },
            { name: '推荐', value: 260 },
            { name: '活动', value: 90 },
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
