---
skill: ant-design-charts
title: Scatter
category: 分布类图表
names: [Scatter]
summary: 散点图，观察两个连续变量的相关性与离群点，大数据需聚合
---

# `Scatter`

> 返回目录：[index.md](../index.md)

## 用途

散点图用点的位置表达两个连续变量的取值，用点的整体形状判断相关性、聚集与离群点。它是唯一能同时容纳"很多条明细"和"两个连续维度"的图表，`xField` / `yField` 都是连续量，还可以用 `sizeField` / `colorField` 附加第三、第四个维度。点子量大时需要聚合或降采样。

## 何时使用 / 何时不用

- 用：看两个连续变量的相关性（价格 vs 销量、时长 vs 转化率）。
- 用：找离群点（异常订单、异常耗时）。
- 用：需要额外通道（颜色、大小）表达第三、第四个维度。
- 不用：x 轴是类目（渠道名、月份），改用 `Column` / `Bar`。
- 不用：只想看单变量分布，改用 `Histogram`。
- 不用：点超过数千且不聚合，渲染会明显卡顿且点会糊成一团。

## 关键配置

| 配置项                | 说明与取值                    | 默认值或注意事项                       |
| --------------------- | ----------------------------- | -------------------------------------- |
| `xField` / `yField`   | 两个连续数值字段              | 必须是 `number`，字符串会退化成类目轴  |
| `colorField`          | 2.x 分系列颜色字段            | 1.x 用 `seriesField`，不要混写         |
| `sizeField`           | 点大小映射字段                | 需要配合大小范围上限，避免极值吃掉画面 |
| `transform`           | `[{ type: 'binX' }]` 一类聚合 | 点量大时用它做分箱聚合，减少绘制数量   |
| `style.opacity`       | 点透明度                      | 密集区用 0.4~0.6 透明度能看出堆叠      |
| `scale.x` / `scale.y` | 值域与对数轴                  | 长尾分布用对数轴，否则点全挤在左下角   |

## 使用规范

1. 点超过 5000 必须聚合（`binX` / `bin` 类 transform）或降采样，否则首屏卡死、视觉上也看不出信息。
2. 点透明度调到 0.4~0.6，密集重叠区域的颜色叠加能反映密度。
3. 类别维度不要当连续 x 轴：类目名放在 x 轴上会让点均匀分布，看起来像"没有关系"。
4. 大小映射必须设上限，否则个别极值点会盖住整片区域。
5. 长尾数据优先考虑对数轴，并在轴标题里注明，避免读者误读斜率。
6. 2.x 用 `colorField`，1.x 用 `seriesField`；两个都不写时点全是同一颜色，无法区分系列。
7. 容器小于 240px 高时点会挤在一起，散点图需要足够的绘图面积。

## 反例

错误：两万点不做聚合，页面直接卡住。

```tsx
// 错误：应该先 binX 聚合或降采样
const config = { data: twentyThousandPoints, xField: 'x', yField: 'y' }
```

错误：类目字段当连续 x 轴，点的分布完全是假的。

```tsx
// 错误：category 是字符串类目
const config = { data, xField: 'category', yField: 'amount' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Scatter } from '@ant-design/plots'

export default ({ points }: { points: any[] }) => {
  const config = useMemo(
    () => ({
      data: points,
      xField: 'price',
      yField: 'sales',
      colorField: 'category',
      // 点量大时先做分箱聚合，减少绘制数量
      transform: points.length > 3000 ? [{ type: 'binX', thresholds: 40 }] : [],
      style: { opacity: 0.5 },
      size: { range: [2, 6] },
      axis: { x: { title: '价格（元）' }, y: { title: '销量（件）' } },
      autoFit: true,
    }),
    [points],
  )

  return (
    <div style={{ width: '100%', height: 360 }}>
      <Scatter {...config} />
    </div>
  )
}
```
