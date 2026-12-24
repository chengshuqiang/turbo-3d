---
skill: echarts
title: themeRiver
category: 图表类型：基础（`series.type`）
names: [themeRiver]
summary: 用随时间流动的色带展示多个主题的量级与结构演变，需配合 singleAxis。
---

# `themeRiver`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

主题河流图：横轴为时间，纵轴为堆叠后的总量，每条色带的厚度表示该主题在该时刻的量级。它同时传达「总量变化」与「结构占比变化」，视觉形态是连续的堆叠色带，比堆叠面积图更强调主题的兴衰与交替。

## 何时使用 / 何时不用

- 用：多个主题（3~6 个）随时间的量级演变，且关注谁在变强、谁在变弱。
- 用：时间跨度长、采样密集的连续数据（日粒度以上）。
- 用：想同时呈现总量与结构，但不想用双图拼接。
- 不用：只需要总趋势，用 `line`；只需要结构快照，用 `pie`/百分比堆叠柱。
- 不用：主题超过 6 个时颜色不可辨，改用筛选或分面小图。
- 不用：需要精确读数各主题绝对值，改用堆叠柱 + tooltip。

## 关键配置 / API

| 配置项 / 方法       | 说明与取值                        | 默认值或注意事项                            |
| ------------------- | --------------------------------- | ------------------------------------------- |
| `singleAxisIndex`   | 绑定第几个 `singleAxis`           | 默认 `0`；必须注册 `SingleAxisComponent`    |
| `data`              | 三元组数组 `[时间, 数值, 主题名]` | 时间需可被解析（字符串/时间戳），且整体有序 |
| `label.show`        | 是否在色带上显示主题名            | 色带较窄时会重叠，建议关闭改用 legend       |
| `label.color`       | 标签颜色                          | 默认 `'#000'`，深色带上看不清               |
| `itemStyle.opacity` | 色带不透明度                      | 默认 `0.8`，多条重叠区靠透明度区分          |
| `emphasis.focus`    | `'series'`/`'self'` 高亮模式      | 大屏交互时用 `'series'` 弱化其他主题        |
| `singleAxis.type`   | 通常 `'time'`，也可 `'category'`  | 用 `'category'` 时 `data` 第一维应为类目名  |

## 使用规范

1. 按需注册 `ThemeRiverChart`、`SingleAxisComponent`、`TooltipComponent`、`LegendComponent`；漏 `SingleAxisComponent` 时整图空白且不报错。
2. 容器高度确定；河流图依赖高度展示层次，低于 200px 时色带会糊成一片。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；大屏长期运行时不要每次刷新都重建实例。
4. `ResizeObserver` 触发 `resize()`；时间轴标签在窄容器中会重叠，用 `singleAxis.axisLabel.interval` 或 `hideOverlap` 控制。
5. 数据是整批替换而非追加，`setOption` 用 `notMerge: true` 更安全，避免旧主题色带残留。
6. 大数据（单个主题上万个时间点）关 `animation`，并先做时间聚合（按天/小时），河流图对逐点渲染非常敏感。
7. 坑：`data` 必须按时间升序排列；乱序会导致色带自交，渲染结果完全不可读。
8. 坑：同一时间点的各主题必须全覆盖（缺失主题要么补 0，要么整点剔除），部分缺失会让色带断裂。
9. 坑：主题数量 >6 时默认调色板相近，需自定义 `color` 并配合 legend 才可分辨。

## 反例

```ts
// 错误：三元组顺序写错为 [主题, 值, 时间]
data: [
  ['A 主题', 120, '2024-01-01'],
  ['B 主题', 90, '2024-01-01'],
]
```

```ts
// 错误：只注册了 ThemeRiverChart，漏 singleAxis，图面空白
echarts.use([ThemeRiverChart, CanvasRenderer])
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { ThemeRiverChart } from 'echarts/charts'
import { LegendComponent, SingleAxisComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  ThemeRiverChart,
  SingleAxisComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
])

// 每个点：[时间, 值, 主题]
const raw: [string, number, string][] = []
const themes = ['搜索', '推荐', '社交', '直接访问']
for (let d = 1; d <= 30; d += 1) {
  const date = `2024-06-${String(d).padStart(2, '0')}`
  themes.forEach((t, i) => raw.push([date, 100 + i * 30 + d * (i + 1), t]))
}

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
  legend: { bottom: 0 },
  singleAxis: {
    type: 'time',
    top: 24,
    bottom: 48,
    left: 56,
    right: 24,
    axisLabel: { hideOverlap: true }, // 窄容器防重叠
  },
  series: [
    {
      type: 'themeRiver',
      label: { show: false }, // 色带内标签易重叠，交给 legend
      itemStyle: { opacity: 0.8 },
      emphasis: { focus: 'series' },
      data: raw,
    },
  ],
}
```
