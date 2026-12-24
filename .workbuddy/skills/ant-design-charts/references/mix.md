---
skill: ant-design-charts
title: Mix
category: 高级组合
names: [Mix]
summary: 多图层同轴叠加，把柱、线等子图配置并列传入共用一套坐标系
---

# `Mix`

> 返回目录：[index.md](../index.md)

## 用途

混合图把多个图层（柱、线、点）画在同一个坐标系里：柱表示绝对量，线表示趋势或比率，二者共用一条 y 轴。`Mix` 通过并列传入子图配置实现图层叠加，适合"总量 + 趋势"这种同一量纲下的复合表达。它是 1.x 的组件名，2.x 中同类需求常由 `Chart` 的 `children` 或具体组件的多图层配置承担。

## 何时使用 / 何时不用

- 用：同一量纲下"柱 + 线"叠加，例如月度销售额柱 + 移动平均线。
- 用：需要在柱状图上叠加一条同单位的目标线或趋势线。
- 用：两个指标共享 y 轴且量级接近，不需要双轴。
- 不用：两个指标量纲不同（金额 vs 百分比），改用 `DualAxes`，不要用 `Mix` 手拼两个坐标系。
- 不用：图层之间数据粒度不一致（一个按天、一个按月），先对齐粒度再叠加。
- 不用：plots 已有专用组件能表达的组合，避免自造轮子。

## 关键配置

| 配置项           | 说明与取值                   | 默认值或注意事项                                               |
| ---------------- | ---------------------------- | -------------------------------------------------------------- |
| 子图配置         | 图层数组，并列传入           | 2.x 用 `children` 承载图层，1.x 用 `geometryOptions`，写法不同 |
| `data`           | 共用数据源或每个图层各自数据 | 各图层 `data` 结构必须一致，否则错位                           |
| `xField`         | 共用横轴字段                 | 各图层的横轴值域必须一致                                       |
| `yField`         | 各图层各自的指标字段         | 同一坐标系下量纲需一致                                         |
| 图层顺序         | 数组顺序即绘制顺序           | 柱在前、线在后，线才不会被盖住                                 |
| `axis` / `scale` | 共用坐标系配置               | 一个坐标系只有一套轴，不要再写第二套                           |

## 使用规范

1. `Mix` 只服务同轴叠加；需要双轴请直接用 `DualAxes`，手拼坐标系会出现轴对不齐、网格线错位。
2. 各图层的数据粒度必须一致：一个按天一个按月叠加，线会落在错误的柱子上。
3. 图层顺序决定遮挡关系，面积/柱必须放在线之前。
4. 同一坐标系只有一个 y 轴，两个指标量级差一个数量级以上时，小量级的线会被压平。
5. 2.x 中图层配置结构变化较大，迁移时按 `children` 重写，不要照搬 1.x 的 `geometryOptions`。
6. 图例要标明各图层的含义（柱=月度实际、线=7 日均），否则读者不知道线是什么。
7. 叠加大数据图层时给柱/线分别关闭动画，避免两套动画互相干扰。

## 反例

错误：用 `Mix` 手拼双坐标系表达不同量纲。

```tsx
// 错误：双轴需求应该用 DualAxes
const config = {
  data,
  xField: 'month',
  children: [
    { type: 'interval', yField: 'amount' },
    { type: 'line', yField: 'rate' },
  ],
}
```

错误：各图层数据粒度不一致，线落到错误的柱子上。

```tsx
// 错误：柱按月、线按天，横轴值域不一致
const config = {
  data: monthlyData,
  children: [{ type: 'interval', yField: 'amount', data: dailyData }],
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Chart } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  // 同轴叠加：柱 + 移动平均线，2.x 用 children 表达图层
  const config = useMemo(
    () => ({
      data,
      children: [
        // 柱在下层
        {
          type: 'interval',
          encode: { x: 'month', y: 'amount' },
          style: { fill: '#5B8FF9', fillOpacity: 0.6 },
        },
        // 线在上层，不会被柱遮住
        {
          type: 'line',
          encode: { x: 'month', y: 'avg' },
          style: { stroke: '#F6BD16', lineWidth: 2 },
        },
      ],
      axis: { y: { title: '金额（万元）' }, x: { title: '月份' } },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 360 }}>
      <Chart {...config} />
    </div>
  )
}
```
