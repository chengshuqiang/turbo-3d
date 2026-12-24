---
skill: ant-design-charts
title: Tiny.Line
category: 流程与指标类图表
names: [Tiny.Line, Tiny.Area]
summary: 微型折线与面积图，卡片与表格内嵌趋势，尺寸 60 到 120px
---

# `Tiny.Line` / `Tiny.Area`

> 返回目录：[index.md](../index.md)

## 用途

微型折线/面积图是去掉坐标轴、图例与交互的极简趋势图，用于表格单元格、指标卡、列表行内展示"最近一段时间的走势形状"。它只回答"在涨还是在跌、波动大不大"，不提供精确读数，通常配合一个当前值和一个变化率一起使用。

## 何时使用 / 何时不用

- 用：指标卡里主数字旁边配一条迷你趋势线。
- 用：表格列为每行展示近 7/30 天走势。
- 用：一屏几十个微型趋势，需要极低渲染成本。
- 不用：需要读数、对比、缩放，改用完整 `Line`。
- 不用：数据点少于 5 个，形状没有意义，用数字加涨跌箭头即可。
- 不用：容器宽度不定且无法给固定尺寸，微型图会抖动。

## 关键配置

| 配置项              | 说明与取值          | 默认值或注意事项                     |
| ------------------- | ------------------- | ------------------------------------ |
| `data`              | 迷你序列（7~30 点） | 点太多时形状被压平，看不出波动       |
| `xField` / `yField` | 时间 / 数值字段     | 与完整图表字段一致，便于复用数据     |
| `width` / `height`  | 固定像素（60~120）  | 不要用 `autoFit`，表格里尺寸必须稳定 |
| `axis` / `legend`   | 关闭                | 微型图没有空间放轴与图例             |
| `animate`           | 关闭                | 几十个实例播放动画会持续掉帧         |
| `scale.y.domain`    | 全组统一值域        | 不统一则长短不可比，会得出反向结论   |

## 使用规范

1. 必须写死宽高（如 96×28），不要用 `autoFit`；flex 或列宽变化会让画布变成 0 高。
2. 关闭坐标轴、图例、tooltip 与动画：80px 画布上它们只是噪点，还拖慢渲染。
3. 同一列/同一组微型图使用统一 y 值域，否则"长短"不可比。
4. 数据点保持 7~30 个；超过 30 个先降采样，否则形状被压成一条平线。
5. 微型图只做趋势提示，精确数值必须有相邻文本，并清理空值避免行高跳动。
6. 不要用平滑曲线：平滑会夸大趋势方向，微型图应保持真实折线。
7. 表格虚拟滚动时要确保实例销毁，几十个画布实例会显著占用内存。

## 反例

错误：微型图用 `autoFit` 且外层无高度，出现空白单元格。

```tsx
// 错误：尺寸不受控
<td>
  <Tiny.Line {...config} autoFit />
</td>
```

## 示例

```tsx
import { useMemo } from 'react'
import { Tiny } from '@ant-design/plots'

// 固定尺寸 + 统一值域，保证同一列表内长短可比
const buildConfig = (trend: any[], max: number) => ({
  data: trend,
  xField: 'date',
  yField: 'value',
  width: 96,
  height: 28,
  axis: false,
  legend: false,
  animate: false,
  scale: { y: { domain: [0, max] } },
})

export default ({ rows }: { rows: any[] }) => {
  // 配置在渲染前批量算好，避免在循环里调用 Hook
  const configs = useMemo(() => {
    const max = Math.max(...rows.flatMap((r) => r.trend.map((p: any) => p.value)))
    return rows.map((r) => buildConfig(r.trend, max))
  }, [rows])

  return (
    <div>
      {rows.map((row, i) => (
        <div key={row.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>{row.name}</span>
          <Tiny.Line {...configs[i]} />
          <span>{row.value}</span>
        </div>
      ))}
    </div>
  )
}
```
