---
skill: ant-design-charts
title: DualAxes
category: 对比类图表
names: [DualAxes]
summary: 双轴图，同一横轴上叠加两个量纲不同的指标，各挂左右一条 y 轴
---

# `DualAxes`

> 返回目录：[index.md](../index.md)

## 用途

双轴图在一个坐标系里叠加两个量纲不同的指标（金额与同比、销量与客单价），左右各一条 y 轴，横轴共用。它解决的是"两个指标想放在一起看相关性、但单位和量级差别很大"的问题。数据通常是两份数组，分别对应左右轴，或一份数组里含两个数值字段。

## 何时使用 / 何时不用

- 用：一个绝对量 + 一个比率（销售额 vs 同比增长率），两者确有业务关联。
- 用：量级差一个数量级，单轴会把小量级指标压成一条平线。
- 用：需要在同一时间点上观察两个指标的同步或背离。
- 不用：两个指标量纲相同，用 `Line` 多系列，不要引入第二根轴。
- 不用：两个指标其实没有因果关系，硬放一起会制造"看起来相关"的错觉。
- 不用：需要第三条轴，说明指标选得太多，应该拆成两张图。

## 关键配置

| 配置项     | 说明与取值                                | 默认值或注意事项                                   |
| ---------- | ----------------------------------------- | -------------------------------------------------- |
| `data`     | 两份数组或一份含多字段的数组              | 2.x 常以数组形式分别喂给左右轴图层                 |
| `xField`   | 共用横轴字段                              | 两份数据的横轴值域必须一致                         |
| `children` | 2.x 的图层数组（柱/线 + 各自的 `yField`） | 1.x 用 `geometryOptions` 数组，不能照搬            |
| 右轴声明   | 在子图层里把 y 轴指向右侧                 | 键名与写法随版本不同，以安装版本为准               |
| `scale.y`  | 锁定各自值域                              | 不锁定时两轴都会随数据自动缩放，制造假交叉         |
| `axis.y`   | 左右轴标题与单位                          | 两条轴都必须写单位，否则读者不知道哪根对应哪个指标 |

## 使用规范

1. 两条 y 轴都必须有标题和单位，颜色建议与对应图形一致，读者才知道谁对谁。
2. 显式锁定两条轴的值域（`scale.y.domain`），否则筛选数据后两轴自动缩放，交叉点位置随机变化，会得出错误结论。
3. 禁止出现第三条轴；需要三个指标时拆图，或把其中一个降级为标注。
4. 柱 + 线的组合最清晰：柱表示绝对量，线表示比率，不要两条都是柱。
5. 两份数据的时间粒度与时间范围必须一致，缺月会让线在横轴上错位。
6. 1.x 的 `yAxis` 数组写法在 2.x 无效，迁移时按 `children` + 子图层轴配置重写。
7. 图例要标明每个系列挂在哪条轴上（在系列名里加"（左轴）/（右轴）"）。

## 反例

错误：两轴都不锁值域，每次筛选后交叉点都在变。

```tsx
// 错误：domain 交给自动计算，视觉上的"交叉"没有意义
const config = {
  data,
  xField: 'month',
  children: [
    { type: 'interval', yField: 'amount' },
    { type: 'line', yField: 'rate' },
  ],
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { DualAxes } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      // 2.x：一份数据，children 里分层指定 yField 与所在轴
      data,
      xField: 'month',
      children: [
        { type: 'interval', yField: 'amount', axis: { y: { title: '金额（万元）' } } },
        {
          type: 'line',
          yField: 'rate',
          // 右轴必须显式声明并锁定值域
          axis: { y: { title: '同比（%）', position: 'right' } },
          scale: { y: { domain: [-20, 60] } },
        },
      ],
      legend: { position: 'top' },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 360 }}>
      <DualAxes {...config} />
    </div>
  )
}
```
