---
skill: ant-design-charts
title: Violin
category: 分布类图表
names: [Violin]
summary: 小提琴图，用轮廓宽度展示分布形状，适合比较多峰分布的分组差异
---

# `Violin`

> 返回目录：[index.md](../index.md)

## 用途

小提琴图是箱线图与密度图的结合：中间的轮廓表示该分组数值的密度分布（越宽表示该数值附近样本越集中），内部通常还叠加箱线或中位数标记。它比箱线图多提供了"分布形状"信息，能看出双峰、偏态这类箱线图会隐藏的特征。数据是"分组字段 + 数值字段"的明细。

## 何时使用 / 何时不用

- 用：需要看分布形状（是否双峰、是否偏态），而不是只看四分位。
- 用：比较少于 6 个分组的分布差异。
- 用：样本量适中（每组几十条以上），密度估计才有意义。
- 不用：样本量很小（每组 < 10 条），轮廓是噪声，改用 `Scatter` 或 `Box`。
- 不用：只需要看中位数与离散程度，`Box` 更紧凑。
- 不用：分组超过 6 个，小提琴会挤在一起难以比较，改用 `Box`。

## 关键配置

| 配置项       | 说明与取值           | 默认值或注意事项                                   |
| ------------ | -------------------- | -------------------------------------------------- |
| `xField`     | 分组字段             | 分组数建议 ≤ 6，超过后轮廓互相压盖                 |
| `yField`     | 数值字段             | 组件内部做密度估计，不预聚合                       |
| `colorField` | 2.x 分组着色字段     | 1.x 用 `seriesField`，不要混写                     |
| 密度带宽     | 核密度估计的平滑参数 | 带宽过大会抹平双峰，过小会变成毛刺，以安装版本为准 |
| 内部箱线     | 是否叠加箱线/中位数  | 建议开启，小提琴单独看不了中位数                   |
| `scale.y`    | 值域与对数轴         | 长尾分布用对数轴，否则轮廓被压扁                   |

## 使用规范

1. 每组样本至少 20~30 条，样本太少时密度曲线是噪声，会得出"双峰"的错误印象。
2. 分组不超过 6 个；再多请改用 `Box` 或分组小图。
3. 核密度带宽要显式关注：带宽过大会把双峰抹成单峰，掩盖真实结构。
4. 建议同时显示中位数标记（内部箱线），否则读者无法读出中心位置。
5. 长尾数据先考虑对数轴，直接线性轴会让大部分轮廓挤在底部。
6. 2.x 用 `colorField`，1.x 用 `seriesField`；混写会得到单色轮廓。
7. 不要用小提琴图做精确读数，占比与分位数交给配套的表格。

## 反例

错误：每组 8 条样本，密度曲线出现虚假的双峰。

```tsx
// 错误：样本过少，密度估计不可靠
const config = { data: tinyGroups, xField: 'group', yField: 'value' }
```

错误：带宽过大，把双峰抹成单峰，掩盖了真实结构。

```tsx
// 错误：平滑参数过大导致特征丢失
const config = { data, xField: 'group', yField: 'value', smooth: true }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Violin } from '@ant-design/plots'

export default ({ samples }: { samples: any[] }) => {
  const config = useMemo(
    () => ({
      data: samples,
      xField: 'department',
      yField: 'duration',
      colorField: 'department',
      // 长尾时长用对数轴，轮廓差异才看得出来
      scale: { y: { type: 'log' } },
      // 同时显示中位数，避免只能看形状
      box: true,
      legend: false,
      autoFit: true,
    }),
    [samples],
  )

  return (
    <div style={{ width: '100%', height: 380 }}>
      <Violin {...config} />
    </div>
  )
}
```
