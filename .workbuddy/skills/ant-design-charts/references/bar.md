---
skill: ant-design-charts
title: Bar
category: 对比类图表
names: [Bar]
summary: 横向条形对比，类目名长或类目数量多时优先于 Column
---

# `Bar`

> 返回目录：[index.md](../index.md)

## 用途

`Bar` 用横向条长表示同一指标在不同类目上的大小，视觉上等价于把 `Column` 转置。它的价值在于标签空间：横向排列的类目文字可以完整左对齐展示，不必斜排或省略。数据形态是"一个维度字段 + 一个数值字段"，多系列时再加一个分系列字段。

## 何时使用 / 何时不用

- 用：类目名长（渠道全称、商品标题、部门名），横排标签能完整显示。
- 用：类目数量 10~30 个，纵向排开后仍可读。
- 用：排名看板，配合按数值降序排列，读者从上往下就是名次。
- 用：多系列分组对比且系列数 2~4，横向分组比纵向更松快。
- 不用：表达时间趋势或连续变化，改用 `Line` / `Area`。
- 不用：类目只有 3~5 个且名字短，`Column` 更符合阅读习惯。
- 不用：需要看构成占比，改用 `Pie` / `Treemap` 或百分比堆叠。

## 关键配置

| 配置项                        | 说明与取值           | 默认值或注意事项                                                          |
| ----------------------------- | -------------------- | ------------------------------------------------------------------------- |
| `xField`                      | 类目（维度）字段     | `Bar` 中仍写在 `xField`，绘制时自动转置为纵向类目                         |
| `yField`                      | 数值字段             | 条长即该值大小，建议配合 `scale` 锁定值域                                 |
| `colorField`                  | 2.x 分系列字段       | 1.x 为 `seriesField`；2.x 推荐 `colorField`，部分图表仍兼容 `seriesField` |
| `stack` / `group` / `percent` | 堆叠 / 分组 / 百分比 | 三者互斥，只能选一个                                                      |

## 使用规范

1. 类目顺序由数据数组顺序决定，先在数据侧按数值降序排好，不要指望图表自动排序。
2. 日期或时间序列不要用 `Bar`：横向条形的类目轴语义是离散类目，容易让人误读为无先后。
3. `stack`、`group`、`percent` 三选一；同时写两个会出现层叠错位且难以排查。
4. 类目超过 30 个时加 `scrollbar` 或改成分页表，硬挤会让条宽小于 2px。
5. 条形图的数值轴从 0 开始，截断轴会让条长比例失真，是最常见的误导来源。
6. 2.x 用 `colorField` + `axis`，1.x 用 `seriesField` + `xAxis`/`yAxis`，不要混写。
7. 长标签场景给左侧留足空间（`axis.y.labelAutoHide: false` 或加宽容器），否则标签被截成省略号。

## 反例

错误：用 `Bar` 画时间序列趋势。

```tsx
// 错误：横轴是数值、纵轴是日期时，趋势语义被破坏
const config = { data, xField: 'date', yField: 'value' }
```

错误：一边分组一边不排序，读图顺序混乱。

```tsx
// 错误：分组后类目乱序，读者无法按大小扫读
const config = { data: raw, xField: 'channel', yField: 'gmv', colorField: 'region', group: true }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Bar } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(() => {
    // 先按数值降序，条形图的名次才成立
    const sorted = [...data].sort((a, b) => b.gmv - a.gmv)
    return {
      data: sorted,
      xField: 'channel',
      yField: 'gmv',
      axis: {
        y: { title: 'GMV（万元）' },
        x: { title: '渠道', labelAutoHide: false },
      },
      // 数值轴从 0 开始，避免条长比例失真
      scale: { y: { domain: [0, Math.max(...data.map((d) => d.gmv)) * 1.1] } },
      autoFit: true,
    }
  }, [data])

  return (
    <div style={{ width: '100%', height: 400 }}>
      <Bar {...config} />
    </div>
  )
}
```
