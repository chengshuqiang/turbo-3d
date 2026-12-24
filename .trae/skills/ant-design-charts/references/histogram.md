---
skill: ant-design-charts
title: Histogram
category: 分布类图表
names: [Histogram]
summary: 直方图，把单变量连续数据分箱后统计频次，必须显式指定分箱
---

# `Histogram`

> 返回目录：[index.md](../index.md)

## 用途

直方图把一个连续变量的取值范围切成若干等宽区间（分箱），用柱高表示落入每个区间的样本数或占比，用于观察分布形态：是否对称、是否有长尾、是否有双峰。它的柱之间没有间隙，这一点把它与 `Column` 区分开。数据是单变量明细数组，分箱由 `transform` 的 `binX`（或组件内置的分箱配置）完成。

## 何时使用 / 何时不用

- 用：看单变量分布形态（订单金额、响应时长、评分）。
- 用：需要判断数据是否需要取对数、是否存在异常长尾。
- 用：样本量较大（几百条以上），分箱后才有统计意义。
- 不用：样本量很少，改用 `Scatter` 或单值列表，分箱后每箱只有一两个点。
- 不用：只比较几个类目的均值，用 `Column`。
- 不用：需要看分组之间的分布差异，改用 `Box` / `Violin`。

## 关键配置

| 配置项                    | 说明与取值                                     | 默认值或注意事项                       |
| ------------------------- | ---------------------------------------------- | -------------------------------------- |
| `data`                    | 单变量明细数组                                 | 每个元素一条原始记录，不要预先聚合     |
| `xField`                  | 连续数值字段                                   | 需要是 `number`，字符串会被当成类目    |
| `transform`               | `[{ type: 'binX', thresholds: n }]` 一类的分箱 | 不写分箱时各图表现不一致，务必显式指定 |
| `binWidth` / `thresholds` | 分箱宽度或箱数                                 | 箱数经验值 `√n` 上下，10~30 之间       |
| `axis`                    | 轴标题与格式化                                 | 横轴标"金额区间"，纵轴标"频次"         |

## 使用规范

1. 必须显式指定分箱参数：不指定时不同版本默认值不同，同一份数据可能画出两种形状。
2. 用 `Histogram` 而不是手工分箱后塞给 `Column`：柱间距语义不同，直方图柱间无间隙。
3. 箱数按样本量取 `√n` 左右（几百条取 15~25），太少看不出形态，太多变成锯齿。
4. 长尾分布（金额、时长）考虑对横轴取对数分箱，否则大部分样本挤在第一箱。
5. 不同分组要比较分布时不要叠在一个直方图上，改用分组小图或 `Violin`。
6. 纵轴既可以放频次也可以放密度（归一化），但必须在轴标题里写清是哪一个。
7. 2.x 用 `transform` + `axis`，1.x 用 `binNumber` / `binWidth` 等旧键，升级时按新写法重写。

## 反例

错误：手工分箱后用 `Column` 冒充直方图，柱间留白造成读图语义错误。

```tsx
// 错误：Column 有柱间距，读者会以为箱子之间有空隙
const binned = raw.map((d) => ({ bucket: Math.floor(d.amount / 100) * 100 }))
const config = { data: binned, xField: 'bucket', yField: 'count' }
```

错误：不写分箱参数，换版本后图形形状变了。

```tsx
// 错误：依赖组件默认分箱
const config = { data: raw, xField: 'amount' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Histogram } from '@ant-design/plots'

export default ({ orders }: { orders: any[] }) => {
  const config = useMemo(
    () => ({
      data: orders,
      xField: 'amount',
      // 显式分箱：20 个箱，结果稳定可复现
      transform: [{ type: 'binX', thresholds: 20 }],
      axis: {
        x: { title: '订单金额（元）' },
        y: { title: '订单数' },
      },
      style: { fill: '#5B8FF9', fillOpacity: 0.85 },
      autoFit: true,
    }),
    [orders],
  )

  return (
    <div style={{ width: '100%', height: 320 }}>
      <Histogram {...config} />
    </div>
  )
}
```
