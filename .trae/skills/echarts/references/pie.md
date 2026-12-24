---
skill: echarts
title: pie
category: 图表类型：基础（`series.type`）
names: [pie]
summary: 用扇形角度表达部分占整体比例，片数控制在 7~8 以内。
---

# `pie`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

表达「一个整体被切成若干份」的构成关系，视觉形态是扇形角度编码占比。核心信息是占比而不是绝对值；只要读者需要比较具体数值，饼图就不如条形图。环形变体（设置 `radius` 内径）适合在中心放总量或图例。

## 何时使用 / 何时不用

- 用：单一维度、部分之和为整体的构成，片数 ≤8 且占比差异明显（如 30% 以上）。
- 用：环形图中心承载总量/KPI 的仪表盘式布局。
- 用：强调「某一项占大头」的叙事场景，配合 `roseType` 做扇区半径差异。
- 不用：多组构成需要横向对比（如三年构成变化），改用百分比堆叠柱或 `bar`。
- 不用：各项占比接近（相差 <5%）或片数 >10，读者无法分辨角度差异，改用排序条形图。
- 不用：表达随时间的变化，用 `line`/`themeRiver`。

## 关键配置 / API

| 配置项 / 方法            | 说明与取值                                      | 默认值或注意事项                        |
| ------------------------ | ----------------------------------------------- | --------------------------------------- |
| `radius`                 | 单值百分比（实心）或 `['45%', '70%']`（环形）   | 默认 `'75%'`；内径过大时扇区太窄难辨识  |
| `center`                 | 圆心位置，如 `['50%', '50%']`                   | 中心放文字时可上移，给下方图例留空间    |
| `roseType`               | `'radius'`（半径表数值）/`'area'`（面积表数值） | 开启后角度不再等分，必须配图例说明      |
| `label.position`         | `'outside'`（外置带引线）/`'inside'`            | 片数 >5 用 `outside`，小屏会互相挤压    |
| `labelLine.length`       | 引线长度                                        | 与 `label.distanceToLabelLine` 配合调整 |
| `itemStyle.borderRadius` | 扇区圆角像素                                    | 圆角会让角度读数的边界变模糊，慎重使用  |
| `minAngle`               | 最小扇区角度                                    | 默认 `0`；用于保证极小的占比仍可点击    |
| `percentPrecision`       | `percent` 精度                                  | 默认 `2`，展示时通常取 0 或 1           |

## 使用规范

1. 按需注册 `PieChart`，需要 tooltip/legend 时补 `TooltipComponent`、`LegendComponent`；饼图不需要 `GridComponent`（没有直角坐标系）。
2. 容器高度确定，且建议正方形或略宽；饼图在宽扁容器里会缩得很小，`radius` 百分比按短边计算。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；切换主题只能销毁重建。
4. 用 `ResizeObserver` 触发 `resize()`；饼图的 `label` 在容器变窄时会溢出，必要时切换为 `'inside'` 或隐藏。
5. 数据项数量变化（增删分区）时用 `setOption(option, { notMerge: true })`，否则旧扇区会残留。
6. 扇形标签的换行与截断在 `label.formatter` 中处理，不要用 CSS 控制（标签绘制在 canvas 内）。
7. 坑：`data` 中未显式给 `name` 的数据项在 legend 里无法开关，也不参与 tooltip 文案。
8. 坑：`roseType` 下角度是等分的，半径才编码数值；若不说明，读者会按面积误读。
9. 坑：合计不为 100% 的数据（如各类目独立计数）用饼图会让读者误以为占比，需在标题中说明口径。

## 反例

```ts
// 错误：12 个片 + 外置标签，窄容器里标签互相覆盖
series: [{ type: 'pie', radius: '75%', label: { position: 'outside' }, data: twelveItems }]
```

```ts
// 错误：数值接近的 6 项用饼图，角度差肉眼不可辨
series: [
  {
    type: 'pie',
    data: [
      { value: 18, name: 'A' },
      { value: 19, name: 'B' },
    ],
  },
]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([PieChart, LegendComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', valueFormatter: (v) => `${v} 万元` },
  legend: { bottom: 0, icon: 'circle' },
  series: [
    {
      type: 'pie',
      radius: ['45%', '70%'], // 环形，中心留给总量
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { position: 'outside', formatter: '{b}\n{d}%' },
      labelLine: { length: 12, length2: 8 },
      data: [
        { value: 1048, name: '直营' },
        { value: 735, name: '分销' },
        { value: 580, name: '线上' },
        { value: 484, name: '其它' },
      ],
    },
  ],
}
```
