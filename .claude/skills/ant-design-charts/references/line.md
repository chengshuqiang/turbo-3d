---
skill: ant-design-charts
title: Line
category: 对比类图表
names: [Line]
summary: 折线图，连续时间趋势的首选，多系列用 colorField 拆分
---

# `Line`

> 返回目录：[index.md](../index.md)

## 用途

折线图用线段的斜率表达变化速率，是时间序列趋势的默认选择。`xField` 放时间或有序维度，`yField` 放指标，多系列时用 `colorField` 拆分并按颜色区分。它的语义前提是横轴有序且连续：读者会默认两点之间的连线代表中间状态，因此类别之间没有顺序时不要用折线。

## 何时使用 / 何时不用

- 用：时间趋势（日/周/月粒度），需要看涨跌与拐点。
- 用：多个指标/渠道在同一时间轴上的走势对比。
- 用：单系列需要看波动区间，可配 `annotations` 目标线。
- 不用：无序类目之间比大小，改用 `Column` / `Bar`（折线暗示了连续性）。
- 不用：类目型横轴（渠道 A/B/C）之间连线没有业务含义。
- 不用：强调累计总量与构成，改用 `Area`。

## 关键配置

| 配置项                   | 说明与取值            | 默认值或注意事项                                                |
| ------------------------ | --------------------- | --------------------------------------------------------------- |
| `xField`                 | 时间或有序维度字段    | 时间格式统一（字符串或时间戳二选一）                            |
| `yField`                 | 指标字段              | 必须是 `number`，字符串会退化成类目轴                           |
| `colorField`             | 2.x 分系列字段        | 1.x 用 `seriesField`；2.x 推荐 `colorField`（额外映射颜色通道） |
| `shapeField`             | 线条形态，如 `smooth` | 平滑曲线会改变读者对中间值的判断，慎用                          |
| `axis.x.labelAutoRotate` | 时间标签拥挤时旋转    | 与 `labelAutoHide` 二选一                                       |
| `scale.y.domain`         | 锁定值域              | 动态数据不锁域，纵轴跳动会误导趋势                              |
| `point` / `label`        | 数据点与数值标签      | 点数多时关闭数据点，否则连成串                                  |

## 使用规范

1. 一份配置只保留一种分组键：2.x 推荐 `colorField`（同时决定图例与配色），1.x 用 `seriesField`；两个都不写或字段名与 `data` 不一致时，所有线同色。
2. 时间字段统一格式并排序：乱序数据会让折线自己交叉，看起来像异常波动。
3. 系列数控制在 5 条以内，超过后颜色难区分，改用小多图或只保留 TOP 系列。
4. 类型/离散数据不要画平滑曲线（`shapeField: 'smooth'`），平滑会"发明"不存在的中间值。
5. 数据点超过 200 个时关闭点标记，只保留线；点标记会让图变得像噪点带。
6. 显式锁定 `scale.y.domain`，避免筛选后纵轴自动缩放被读成"暴跌/暴涨"。
7. 断点（缺数据）不要用 0 补齐并连线，应保留缺口或用虚线，否则趋势被伪造。

## 反例

错误：分组字段名与 `data` 里的键不一致，多条线全是一个颜色。

```tsx
// 错误：data 里的分组字段叫 channel，配置写成了 channelName，分组失效
const config = { data, xField: 'date', yField: 'value', colorField: 'channelName' }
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
      colorField: 'channel',
      axis: {
        x: { labelAutoRotate: true, title: '日期' },
        y: { title: '订单数' },
      },
      // 锁定值域，筛选后纵轴不跳
      scale: { y: { domain: [0, 2000] } },
      // 点数多时去掉点标记
      point: { size: 2, shape: 'circle' },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 320 }}>
      <Line {...config} />
    </div>
  )
}
```
