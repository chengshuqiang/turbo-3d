---
skill: ant-design-charts
title: stack
category: G2 配置项：数据与图形映射
names: [stack, group, percent]
summary: 堆叠、分组、百分比三种多系列排布模式，三者互斥只能选其一
---

# `stack` / `group` / `percent`

> 返回目录：[index.md](../index.md)

## 用途

这三个键决定多系列柱/条/面积在坐标上的排布方式：`stack` 让系列在同一个基线上向上累加，`group` 让系列在类目内并排，`percent` 把累加结果归一化成占比。它们只在存在 `colorField`（1.x 为 `seriesField`）分组时才有意义，且三者互斥。选错会让图表语义完全改变。

## 何时使用 / 何时不用

- 用：`group`——要比较同一类目内各系列的具体大小（A 渠道 vs B 渠道）。
- 用：`stack`——要看总量，同时想看各系列的贡献。
- 用：`percent`——要看构成占比随类目/时间的变化。
- 不用：`stack` 用于不可加总的指标（转化率、均价、百分比），总值没有业务含义。
- 不用：`group` 用于系列超过 5 个且类目很多，柱子会细到看不清。
- 不用：`percent` 用于量级比占比更重要的场景，绝对值信息会被完全丢掉。

## 关键配置

| 配置项       | 说明与取值               | 默认值或注意事项                                             |
| ------------ | ------------------------ | ------------------------------------------------------------ |
| `stack`      | `true` 开启堆叠          | 与 `group`、`percent` 互斥                                   |
| `group`      | `true` 开启并排分组      | 系列数 × 类目数决定柱宽，过多会变细线                        |
| `percent`    | 百分比堆叠               | 等价于 `transform: [{ type: 'normalizeY' }]`，以安装版本为准 |
| `colorField` | 2.x 分组字段             | 1.x 用 `seriesField`，且与 `isStack` / `isGroup` 搭配        |
| `transform`  | 2.x 的等价变换           | `normalizeY`、`dodgeX`、`stackY` 与上述开关等价              |
| 默认值       | 三者都不写时系列重叠绘制 | 常见"柱子叠在一起"问题就是漏写模式                           |

## 使用规范

1. `stack` / `group` / `percent` 只能选一个，同时写两个会出现重叠错位，且很难排查。
2. 堆叠前确认指标可加总：金额、人数、单量可以；比率、均价、转化率不行。
3. 百分比堆叠交给组件（`percent` 或 `normalizeY`），不要先手算百分比再堆叠，否则绝对值丢失。
4. `group` 模式下系列数 × 类目数控制在 40 以内，超过后柱宽不足 6px，改横向 `Bar` 或拆分。
5. 默认排序会影响可读性：堆叠时把波动最小的系列放底层，视觉更稳定。
6. 2.x 用 `colorField` + `stack`，1.x 用 `seriesField` + `isStack`；混写会得到单系列。
7. 堆叠面积/柱的 tooltip 要能区分总量与分项，否则读者会误把某一段当成总量。

## 反例

错误：同时写 `stack` 与 `group`，柱子互相重叠。

```tsx
// 错误：两种模式互斥
const config = {
  data,
  xField: 'month',
  yField: 'value',
  colorField: 'channel',
  stack: true,
  group: true,
}
```

错误：把转化率堆叠，得到没有业务含义的"总转化率"。

```tsx
// 错误：比率不可加总
const config = {
  data,
  xField: 'month',
  yField: 'conversionRate',
  colorField: 'channel',
  stack: true,
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Column } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'month',
      yField: 'amount',
      colorField: 'channel',
      // 三选一：这里用堆叠，看总量与构成
      stack: true,
      axis: { y: { title: '金额（万元）' }, x: { title: '月份' } },
      legend: { position: 'top' },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 360 }}>
      <Column {...config} />
    </div>
  )
}
```
