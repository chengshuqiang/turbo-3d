---
skill: ant-design-charts
title: Funnel
category: 流程与指标类图表
names: [Funnel]
summary: 转化漏斗，按业务阶段顺序展示逐级流失，阶段必须有序传入
---

# `Funnel`

> 返回目录：[index.md](../index.md)

## 用途

漏斗图把一串有先后顺序的业务阶段从上到下排列，每层的高度或宽度表示该阶段的量，层与层之间的收缩即流失。`xField` 放阶段名、`yField` 放数值，阶段数组的顺序就是业务顺序，组件不会重排。它只回答一个问题：从第一步到最后一步，用户在哪一层掉得最多。

## 何时使用 / 何时不用

- 用：有明确顺序的转化链路（曝光 → 点击 → 加购 → 下单 → 支付）。
- 用：需要快速定位流失最严重的那一层。
- 不用：阶段之间没有先后关系，用 `Bar` 比较即可。
- 不用：阶段超过 7 个，改用分步转化表或按环节拆成多个小图。
- 不用：需要展示同一阶段的多渠道构成，改用堆叠 `Column`。

## 关键配置

| 配置项       | 说明与取值                | 默认值或注意事项                                       |
| ------------ | ------------------------- | ------------------------------------------------------ |
| `xField`     | 阶段名字段                | 顺序由 `data` 数组顺序决定，组件不按数值排序           |
| `yField`     | 阶段数值字段              | 各阶段口径必须一致（同一批用户、同一时间窗）           |
| `colorField` | 2.x 阶段着色字段          | 1.x 用 `seriesField`；阶段本身就是维度，通常不必再上色 |
| `label`      | 层内文本（阶段名 + 数值） | 建议同时显示转化率，否则读者要自己算                   |
| `scale.y`    | 值域                      | 保持从 0 开始，截断会夸大流失                          |

## 使用规范

1. 阶段顺序必须按业务先后排列，乱序会得出完全错误的结论（例如把"支付"放在"曝光"前面）。
2. 各阶段的口径必须统一：同一时间窗、同一批用户、同一去重规则，否则漏斗是假的。
3. 相邻层之间要标出转化率（`label` 里带百分比），只给绝对值读者要自己算。
4. 漏斗只能表达逐级收敛；如果某一层出现放大（数值变大），说明口径有问题，先查数据再画图。
5. 阶段数控制在 7 个以内，超过后每层高度不足 24px，标签会被吞掉。
6. 不要在漏斗里堆叠渠道构成，那会让"每层只有一个总量"的前提失效，改用堆叠柱状图。
7. 2.x 写 `colorField`，1.x 写 `seriesField`；漏斗通常不需要分组着色，别为了好看引入额外维度。

## 反例

错误：阶段乱序传入，流失结论完全反向。

```tsx
// 错误：数组顺序就是阶段顺序
const data = [
  { stage: '支付', value: 1200 },
  { stage: '曝光', value: 120000 },
  { stage: '点击', value: 18000 },
]
```

错误：各阶段统计口径不同（曝光按 PV、支付按 UV），漏斗不可比。

```tsx
// 错误：口径不一致，转化率毫无意义
const data = [
  { stage: '曝光', value: pv },
  { stage: '支付', value: uv },
]
```

## 示例

```tsx
import { useMemo } from 'react'
import { Funnel } from '@ant-design/plots'

export default ({ stages }: { stages: any[] }) => {
  // 阶段顺序来自业务定义，这里显式排好，不依赖接口顺序
  const order = ['曝光', '点击', '加购', '下单', '支付']
  const data = [...stages].sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage))

  const config = useMemo(
    () => ({
      data,
      xField: 'stage',
      yField: 'value',
      // 层内同时显示数值与占比
      label: { text: (d: any) => `${d.stage} ${d.value}`, position: 'inside' },
      // 阶段已标注，图例冗余
      legend: false,
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 400 }}>
      <Funnel {...config} />
    </div>
  )
}
```
