---
skill: ant-design-charts
title: Tiny.Ring
category: 流程与指标类图表
names: [Tiny.Ring]
summary: 微型环形图，卡片角标或列表行内展示单一占比，环内不放多段
---

# `Tiny.Ring`

> 返回目录：[index.md](../index.md)

## 用途

微型环形图是一个小尺寸的单段圆环，用弧长表达一个占比（已用 62%），用于卡片角标、列表行内的占比提示。它是 `Pie` 的极简版本：没有图例、没有标签、通常只有两段（已完成 + 剩余背景）。设计价值是"一眼看到占比"而不占空间。

## 何时使用 / 何时不用

- 用：卡片右上角的占比角标（配额、完成率）。
- 用：列表行内的小圆环 + 旁边一个数字。
- 用：需要与 `Tiny.Progress` 区分场景时的圆形表达（空间更紧、需要强调占比感）。
- 不用：环内要放多段构成，小尺寸下无法分辨，改用 `Pie` 或 `Tiny.Ring` 多实例。
- 不用：需要精确读数，环内必须配数字文字。

## 关键配置

| 配置项                   | 说明与取值             | 默认值或注意事项             |
| ------------------------ | ---------------------- | ---------------------------- |
| `percent` / 数值字段     | 单一占比               | 只表达一段，多个值会互相压盖 |
| `width` / `height`       | 固定像素（40~80 见方） | 不要用 `autoFit`             |
| `innerRadius` / `radius` | 环宽比例               | 环太细在小尺寸下看不清       |

## 使用规范

1. 只放一段数据：环形图小尺寸下多段会互相压盖，读者只能看到"一块颜色"。
2. 必须写死宽高（40~80px），用 `autoFit` 在卡片重排时会得到 0 尺寸。
3. 中心或旁边必须给数字（"62%"），弧形长度不足以精确读数。
4. 背景环用浅灰，保证 0% 时仍能被识别为一个环形控件而不是空白。
5. 语义色固定（占用类蓝绿、告警类红），不要按数值随机取色。
6. 关闭动画与 tooltip：卡片角标尺寸太小，悬浮提示难以命中。
7. 与 `Tiny.Progress` 在同一列表里混用时，含义要一致（都表示占比），不要一个是完成度一个是容量。

## 反例

错误：微型环里放多段数据，小尺寸下糊成一团。

```tsx
// 错误：三段数据在 48px 环里无法分辨
const config = {
  data: [
    { type: 'a', value: 40 },
    { type: 'b', value: 35 },
    { type: 'c', value: 25 },
  ],
  colorField: 'type',
}
```

错误：环内没有数字，读者只能估读。

```tsx
// 错误：弧长肉眼分辨精度有限
const config = { percent: 0.62, width: 48, height: 48 }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Tiny } from '@ant-design/plots'

export default ({ percent }: { percent: number }) => {
  const config = useMemo(
    () => ({
      // 单段占比，0~1 口径
      percent,
      width: 56,
      height: 56,
      // 环宽适中，56px 下仍可辨认
      innerRadius: 0.7,
      style: { fill: percent > 0.9 ? '#F4664A' : '#5B8FF9' },
      // 微型图关闭轴、图例与动画
      axis: false,
      legend: false,
      animate: false,
    }),
    [percent],
  )

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Tiny.Ring {...config} />
      {/* 数字单独给，环只做视觉提示 */}
      <span>{`${(percent * 100).toFixed(0)}%`}</span>
    </div>
  )
}
```
