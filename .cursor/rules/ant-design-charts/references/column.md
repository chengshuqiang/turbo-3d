---
skill: ant-design-charts
title: Column
category: 对比类图表
names: [Column]
summary: 离散类目之间的数值对比，支持分组、堆叠与百分比三种模式
---

# `Column`

> 返回目录：[index.md](../index.md)

## 用途

柱状图用柱高对比离散类目上的同一个指标，是最基础的比较型图表。数据形态是"一个类目字段 + 一个数值字段"，多系列时再加一个分组字段，并用 `group`（并排）、`stack`（堆叠）、`percent`（百分比堆叠）选择呈现方式。它是"类目数量少、名字短、要精确比较"场景的默认选择。

## 何时使用 / 何时不用

- 用：类目数量 3~15 个，需要横向精确比较大小。
- 用：多系列并排对比（不同渠道在不同月份的柱高）。
- 用：看总量构成，堆叠后同时读总量与分层贡献。
- 用：看构成占比随类目变化，用百分比堆叠。
- 不用：类目超过 15 个，改 `Bar`（类目少占宽度）或加 `scrollbar`。
- 不用：时间序列的连续趋势，改用 `Line` / `Area`，柱与柱之间不暗示连续。
- 不用：只有一个类目的单一完成率，改用 `Gauge` / `Bullet`。

## 关键配置

| 配置项       | 说明与取值     | 默认值或注意事项                                                |
| ------------ | -------------- | --------------------------------------------------------------- |
| `xField`     | 类目字段       | 类目过多时标签会重叠，开 `labelAutoRotate` 或改 `Bar`           |
| `yField`     | 数值字段       | 数值轴默认从 0 开始，截断会失真                                 |
| `colorField` | 2.x 分系列字段 | 1.x 用 `seriesField`；2.x 推荐 `colorField`（额外映射颜色通道） |
| `group`      | 并排分组       | 与 `stack`、`percent` 互斥                                      |
| `stack`      | 堆叠           | 指标必须可加总                                                  |
| `percent`    | 百分比堆叠     | 等价 `transform: [{ type: 'normalizeY' }]`，以安装版本为准      |
| `axis`       | 轴标题与标签   | 2.x 统一轴配置；1.x 用 `xAxis` / `yAxis`                        |

## 使用规范

1. `group` / `stack` / `percent` 只能三选一，同时写两个会得到重叠错位的柱子。
2. 不要自己算百分比后再堆叠：用 `percent` 或 `normalizeY`，标签与 tooltip 才会显示正确口径。
3. 堆叠前确认指标可加总，转化率、均价、比率类禁止堆叠。
4. 类目超过 15 个时改横向 `Bar`，或配 `scrollbar` 让用户横向滚动，不要压缩柱宽到 2px。
5. 数值轴保持从 0 开始；确需截断在 `scale.y.domain` 显式声明，并在标题里注明。
6. 柱宽 (`style.columnWidth` 一类键名随版本不同) 与容器高度要匹配：柱太多而容器矮时，留白会挤掉柱体。
7. 2.x 用 `colorField` + `axis`，1.x 用 `seriesField` + `xAxis`/`yAxis`，同一文件不要混写。

## 反例

错误：同时开分组和堆叠，柱子互相重叠。

```tsx
// 错误：group 与 stack 互斥
const config = {
  data,
  xField: 'month',
  yField: 'value',
  colorField: 'channel',
  group: true,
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
      // 百分比堆叠：由组件归一化，不要手算
      percent: true,
      axis: {
        x: { labelAutoRotate: true, title: '月份' },
        y: { title: '占比' },
      },
      scale: { color: { range: ['#5B8FF9', '#5AD8A6', '#F6BD16'] } },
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
