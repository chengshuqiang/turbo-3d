---
skill: ant-design-charts
title: Tiny.Column
category: 流程与指标类图表
names: [Tiny.Column]
summary: 微型柱状图，用于表格单元格或卡片内的周期波动快速对比
---

# `Tiny.Column`

> 返回目录：[index.md](../index.md)

## 用途

微型柱状图是"无坐标轴、无图例、极小尺寸"的柱状图，用来在表格单元格、指标卡里塞一行周期数据（近 7 天、近 12 周）。它不承担分析职责，只提供"形状感"：让人一眼看出哪一天高、哪一天低，精确数值由同行的文字列给出。

## 何时使用 / 何时不用

- 用：表格里每一行附一列趋势（近 7 天销量波动）。
- 用：指标卡右下角的迷你图示，尺寸 60~120px。
- 用：需要在一屏内展示几十个迷你趋势。
- 不用：需要读数或精确对比，用完整 `Column` 或表格数字。
- 不用：需要下结论的主图，微型图省略了坐标轴，无法判断量级。
- 不用：触摸端且列宽极小（< 40px），tooltip 无法命中。

## 关键配置

| 配置项               | 说明与取值             | 默认值或注意事项                           |
| -------------------- | ---------------------- | ------------------------------------------ |
| `data`               | 该行/该卡的周期数据    | 通常 7~12 个点，多了看不清                 |
| `xField` / `yField`  | 时间 / 数值字段        | 与完整图表字段一致，便于共用数据           |
| `width` / `height`   | 固定像素尺寸（60~120） | 不能依赖 `autoFit`，表格重排会导致尺寸抖动 |
| `axis`               | 整体隐藏               | 传 `false` 关闭两轴                        |
| `legend` / `animate` | 关闭                   | 表格内几十个实例，动画会持续掉帧           |
| `scale.y.domain`     | 全列统一值域           | 不统一时每行按自身最大值缩放，长短不可比   |

## 使用规范

1. 必须写死 `width` / `height`（如 96×28），不要用 `autoFit`，列宽变化时画布会变成 0 高。
2. 关闭坐标轴、图例与动画：这三项在 80px 画布里只会变成噪点与卡顿。
3. 数据点控制在 7~12 个，超过就失去"一眼看清"的能力。
4. 同一列所有微型图使用同一 y 值域，否则长短不可比，读者会得出反向结论。
5. 只做形状提示，精确数值放在相邻文字列，不要让读者从微型图读数。
6. 空数据渲染占位（"—"或灰条），不要输出 0 高度图导致行高跳动。
7. 表格虚拟滚动时确保实例销毁，几十上百个画布实例会明显吃内存。

## 反例

错误：用 `autoFit` 且容器无固定高度，单元格变空白。

```tsx
// 错误：表格列宽变化时尺寸不可控
<td style={{ width: 90 }}>
  <Tiny.Column {...config} autoFit />
</td>
```

## 示例

```tsx
import { useMemo } from 'react'
import { Tiny } from '@ant-design/plots'

// 全列共用配置工厂：固定尺寸 + 统一值域
const buildConfig = (trend: any[], max: number) => ({
  data: trend,
  xField: 'day',
  yField: 'value',
  width: 96,
  height: 28,
  axis: false,
  legend: false,
  animate: false,
  scale: { y: { domain: [0, max] } },
})

export default ({ rows }: { rows: any[] }) => {
  // 配置在 map 之前算好，避免在循环里调用 Hook
  const configs = useMemo(() => {
    const max = Math.max(...rows.flatMap((r) => r.trend.map((p: any) => p.value)))
    return rows.map((r) => buildConfig(r.trend, max))
  }, [rows])

  return (
    <table>
      <tbody>
        {rows.map((row, i) => (
          <tr key={row.id}>
            <td>{row.name}</td>
            <td>
              <Tiny.Column {...configs[i]} />
            </td>
            <td>{row.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
```
