---
skill: ant-design-charts
title: Waterfall
category: 对比类图表
names: [Waterfall]
summary: 瀑布图，按业务顺序拆解增减项，展示从起点到终点的累加过程
---

# `Waterfall`

> 返回目录：[index.md](../index.md)

## 用途

瀑布图把一串增减项按顺序累加成一个结果：每根柱子从上一根的终点开始，正向表示增加、负向表示减少，最后落到总量。它适合"拆解"类叙事：收入 − 成本 − 费用 = 利润、期初库存 + 入库 − 出库 = 期末库存。数据必须带正负值并按业务顺序排列。

## 何时使用 / 何时不用

- 用：需要解释一个总量是怎么被若干因素加减出来的。
- 用：增减项有明确业务顺序（财务科目、库存流水）。
- 用：需要一眼看出"贡献最大的一项"是加项还是减项。
- 不用：类目之间没有累加关系，用 `Column` 直接比较。
- 不用：需要看时间趋势，用 `Line`。

## 关键配置

| 配置项              | 说明与取值                   | 默认值或注意事项                             |
| ------------------- | ---------------------------- | -------------------------------------------- |
| `data`              | 带正负值的增减项，按业务顺序 | 顺序即叙事顺序，不要按数值排序               |
| `xField` / `yField` | 项目名 / 增减值              | 负值必须传负数，不要用额外字段标记方向       |
| 小计/总计行         | 特殊标记的汇总项             | 部分版本支持，写法以安装版本为准             |
| `colorField`        | 2.x 着色（增/减）            | 1.x 用 `seriesField`；增绿减红需考虑色盲友好 |
| `label`             | 柱上数值与正负号             | 必须显示数值，瀑布图的读法是逐项累加         |
| `scale.y.domain`    | 值域，含 0 与累计峰值        | 值域不足会让柱子溢出画布                     |

## 使用规范

1. 顺序即叙事：按业务发生顺序排列，按数值大小排序会让累加过程不可读。
2. 增减用正负值表达，不要用两个字段分别表示"增加"和"减少"，会导致累计逻辑出错。
3. 小计行（如"毛利润""净利润"）要单独标注并视觉区分，不能混进增减项里一起累加。
4. 柱上必须显示数值与正负号，读者需要逐项核对累计结果。
5. 值域要覆盖"累计峰值"而不只是单项最大值，否则中间某根柱子会溢出。
6. 配色注意色盲友好：不要只用红绿，配合箭头或正负号。

## 反例

错误：按数值大小排序，累加过程失去业务含义。

```tsx
// 错误：瀑布图的顺序是叙事结构
const data = [...raw].sort((a, b) => b.value - a.value)
```

## 示例

```tsx
import { useMemo } from 'react'
import { Waterfall } from '@ant-design/plots'

export default ({ items }: { items: any[] }) => {
  // 顺序由业务定义，负值直接传负数
  const data = useMemo(
    () => [
      { name: '期初库存', value: 1200 },
      ...items.map((i) => ({ name: i.name, value: i.delta })),
      { name: '期末库存', value: items.reduce((s, i) => s + i.delta, 1200) },
    ],
    [items],
  )

  const config = useMemo(
    () => ({
      data,
      xField: 'name',
      yField: 'value',
      // 值域要覆盖累计峰值，避免中途溢出
      scale: { y: { domain: [0, 2000] } },
      label: { text: (d: any) => `${d.value > 0 ? '+' : ''}${d.value}` },
      axis: { y: { title: '库存（件）' }, x: { labelAutoRotate: true } },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 380 }}>
      <Waterfall {...config} />
    </div>
  )
}
```
