---
skill: ant-design-charts
title: colorField
category: G2 配置项：数据与图形映射
names: [colorField]
summary: 2.x 的分系列颜色字段，决定图例与配色分组，对应 1.x 的 seriesField
---

# `colorField`

> 返回目录：[index.md](../index.md)

## 用途

`colorField` 是 2.x（G2 5）中把某个字段映射到颜色通道的配置，与 1.x 的 `seriesField` 语义相近，但会额外绑定颜色通道。它同时决定三件事：图形按该字段拆成多个视觉分组、图例按该字段生成、配色按该字段的类目数分配。在 config 里，它是"多系列"的唯一开关，没有它时所有图形同色。

## 何时使用 / 何时不用

- 用：一张图里要区分 2~8 个系列（渠道、地区、产品线）。
- 用：需要图例告诉读者颜色代表什么。
- 用：堆叠/分组图形的分组依据。
- 不用：只有单一系列，加了反而多出一个无意义的图例。
- 不用：字段分类超过 8~10 类，配色无法区分，改用 `shapeField`、小多图或先 TOP N 合并。
- 不用：想用颜色表达数值大小（连续量），那是 `scale.color` 的色带职责，不是 `colorField` 的分组。

## 关键配置

| 配置项                      | 说明与取值         | 默认值或注意事项                                                          |
| --------------------------- | ------------------ | ------------------------------------------------------------------------- |
| `colorField`                | 字段名字符串或函数 | 2.x 写法；1.x 用 `seriesField`；2.x 推荐 `colorField`（额外映射颜色通道） |
| 字段值                      | 该字段应为离散类目 | 连续数值会被当离散分组，得到大量颜色                                      |
| `scale.color.range`         | 覆盖默认色板       | 长度要与类目数匹配，短了会循环取色                                        |
| `legend`                    | 图例位置与形态     | 图例由 `colorField` 自动生成，不需要手写数据                              |
| `colorField` + `shapeField` | 同时映射两个维度   | 两个通道表达同一维度属于冗余，图例会重复                                  |

## 使用规范

1. 一份配置只保留一种分组键：2.x 推荐 `colorField`，1.x 只用 `seriesField`；分组字段缺失或与 `data` 的键不一致时会得到全同色图。
2. 分类数控制在 8 个以内；超过请先做 TOP N + "其他"，或者改用 `Bar` 分组而不是上色。
3. 固定色板 `scale.color.range`，保证筛选、翻页后同一类目的颜色不漂移。
4. 不要把数值字段直接当 `colorField`：连续值会被拆成几十个类目，图例炸开。
5. 用 `colorField` 分组后，堆叠/分组模式（`stack` / `group`）必须显式指定，否则图形会重叠绘制。
6. 深色主题下要同步调整色板明度，默认色板在深色底上对比不足。
7. 图例与 tooltip 的类目名要一致（都来自 `colorField`），不要在 tooltip 里另起一套命名。

## 反例

错误：2.x 里写 1.x 的 `seriesField`，多系列图变成单色。

```tsx
// 错误：2.x 不识别 seriesField
const config = { data, xField: 'date', yField: 'value', seriesField: 'channel' }
```

错误：用连续数值字段上色，图例出现几十个条目。

```tsx
// 错误：amount 是连续值，不适合做分组
const config = { data, xField: 'date', yField: 'value', colorField: 'amount' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'date',
      yField: 'value',
      // 2.x 分系列字段：按渠道拆线并生成图例
      colorField: 'channel',
      // 固定色板，保证跨筛选颜色一致
      scale: { color: { range: ['#5B8FF9', '#5AD8A6', '#F6BD16', '#E8684A'] } },
      legend: { position: 'top' },
    }),
    [data],
  )

  return <Line {...config} />
}
```
