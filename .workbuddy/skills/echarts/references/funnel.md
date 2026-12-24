---
skill: echarts
title: funnel
category: 图表类型：基础（`series.type`）
names: [funnel]
summary: 用逐层收窄的梯形表达单链路转化流失，各层必须是同一批数据的子集。
---

# `funnel`

> ECharts（echarts）· 分类：图表类型：基础（`series.type`）
> 返回目录：[index.md](../index.md)

## 用途

表达一条链路上各环节的转化与流失，视觉形态是自上而下逐层收窄的梯形。宽度编码数量，层与层之间的落差即流失。它隐含「后一层是前一层的子集」这一前提，仅适用于单漏斗、同口径的转化数据。

## 何时使用 / 何时不用

- 用：注册/下单/支付这类严格父子集关系的转化链路，层数 3~6。
- 用：需要突出某一层流失异常，配合 `label` 显示层间转化率。
- 用：多个漏斗横向对比（如不同渠道），用多个 series 分列。
- 不用：各层不是同一批数据的子集（比如各渠道独立统计的人数），用 `bar`。
- 不用：只比较各步骤绝对值、不强调流失，排序条形图更准确。
- 不用：层数超过 7 时梯形太窄，改用带转化率标注的 `bar` 或 `sankey`。

## 关键配置 / API

| 配置项 / 方法           | 说明与取值                             | 默认值或注意事项                                               |
| ----------------------- | -------------------------------------- | -------------------------------------------------------------- |
| `sort`                  | `'descending'`/`'ascending'`/`'none'`  | 默认 `'descending'`；`'none'` 时按 `data` 原顺序，不做数值排序 |
| `min` / `max`           | 数值映射到梯形宽度区间的上下限         | 默认自动取数据极值；多漏斗对比时要显式设为相同范围             |
| `minSize` / `maxSize`   | 最窄/最宽处的尺寸（百分比或像素）      | 默认 `'0%'`/`'100%'`；`minSize` 太小会让末层消失               |
| `gap`                   | 层间距像素                             | 默认 `0`；加 `gap` 便于分层 hover                              |
| `funnelAlign`           | `'left'/'right'/'center'` 对齐方式     | 默认 `'center'`                                                |
| `label.position`        | `'inside'/'left'/'right'/'insideLeft'` | 层高小时用外侧标签                                             |
| `labelLine.length`      | 外置标签引线长度                       | 与 `label.position` 外侧值配合                                 |
| `itemStyle.borderColor` | 层间描边色                             | 加白色描边能强化分层边界                                       |

## 使用规范

1. 按需注册 `FunnelChart`，配 `TooltipComponent`、`LegendComponent`；漏斗没有坐标系，不需要 `GridComponent`。
2. 容器高度确定；漏斗按高度均分层，容器过矮时层高不足以放 `inside` 标签。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`label` 绘制在 canvas 内，不能用 CSS 控制文字。
4. `ResizeObserver` 触发 `resize()`；漏斗宽度按容器宽度百分比计算，窄屏下需切到 `label.position: 'inside'`。
5. 层数变化（增删环节）用 `notMerge: true`，否则旧层会在图例与数据映射里残留。
6. 坑：各层数值必须逐层递减；若数据出现回升（后一层大于前一层），`sort: 'descending'` 会重排成非业务顺序，语义直接错乱，应先校验数据。
7. 坑：`min`/`max` 不统一时，两个漏斗并排对比会得出错误结论——同一百分比在不同图里对应不同数量。
8. 坑：`minSize` 设为 `'0%'` 时末层宽度为 0 不可见也点不到，建议留 `'8%'` 左右。

## 反例

```ts
// 错误：各层来自不同统计口径，不是子集，却画成漏斗
series: [
  {
    type: 'funnel',
    data: [
      { value: 100, name: '曝光' },
      { value: 320, name: '点击' },
    ],
  },
]
```

```ts
// 错误：两个漏斗各自自动计算 max，视觉比例不可比
series: [
  { type: 'funnel', name: '渠道A', left: '5%', width: '40%', data: a },
  { type: 'funnel', name: '渠道B', left: '55%', width: '40%', data: b },
]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { FunnelChart } from 'echarts/charts'
import { LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([FunnelChart, LegendComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', formatter: '{b}: {c}（占比 {d}%）' },
  legend: { bottom: 0 },
  series: [
    {
      type: 'funnel',
      left: '10%',
      right: '10%',
      top: 24,
      bottom: 48,
      sort: 'descending', // 保持业务链路顺序（数据本身逐层递减）
      gap: 2,
      minSize: '12%', // 末层不至于消失
      maxSize: '100%',
      label: { position: 'inside', formatter: '{b} {c}' },
      itemStyle: { borderColor: '#fff', borderWidth: 1 },
      emphasis: { label: { fontSize: 14 } },
      data: [
        { value: 10000, name: '访问' },
        { value: 4200, name: '注册' },
        { value: 1500, name: '下单' },
        { value: 900, name: '支付' },
      ],
    },
  ],
}
```
