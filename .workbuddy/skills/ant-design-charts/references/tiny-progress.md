---
skill: ant-design-charts
title: Tiny.Progress
category: 流程与指标类图表
names: [Tiny.Progress]
summary: 微型进度条图，列表行内展示完成度或配额占用，不含文字说明
---

# `Tiny.Progress`

> 返回目录：[index.md](../index.md)

## 用途

微型进度图是一个极简的条状进度指示，用一条已完成/总量比例的横条表达完成度，适合列表行内、表格单元格中的配额占用、任务完成度。它的定位是"状态提示"而非分析图表：没有坐标轴、没有刻度、不承载文字，数值必须由同行的文字列给出。

## 何时使用 / 何时不用

- 用：列表每行展示"已用 / 总量"的占比（存储、配额、名额）。
- 用：任务列表中展示完成度，尺寸与行高匹配（高 8~16px）。
- 用：需要在一屏内铺几十个进度条，渲染开销要极低。
- 不用：需要展示百分比数字与说明文字，改用普通进度条组件（Ant Design `Progress`）。
- 不用：需要看历史趋势，改用 `Tiny.Line`。

## 关键配置

| 配置项               | 说明与取值          | 默认值或注意事项                               |
| -------------------- | ------------------- | ---------------------------------------------- |
| `percent` / 数值字段 | 完成比例            | 口径（0~1 或 0~100）与版本相关，以安装版本为准 |
| `width` / `height`   | 固定像素（高 8~16） | 不要用 `autoFit`，行高变化会导致抖动           |
| `style`              | 已完成/背景色       | 用语义色：正常蓝绿、超限红                     |
| 超出上限的处理       | 进度 > 100% 的表现  | 需要明确"封顶显示"还是"标红"，避免读者误解     |

## 使用规范

1. 必须写死宽高，高度与行高对齐（8~16px），用 `autoFit` 会在行高变化时抖动。
2. 数值口径先确认（0.78 与 78 的区别），传错会让进度条永远是满格或空条，以安装版本为准。
3. 语义色固定：正常用主色/绿色，超过配额用红色，不要按数值区间随机取色。
4. 进度超过 100% 时必须有明确策略（封顶 + 标红），否则图形会溢出容器或截断失真。
5. 微型图不承载文字，百分比数字与"已用/总量"必须放在相邻文本列。
6. 关闭动画；列表里几十个进度条同时做入场动画会明显掉帧。
7. 空值渲染为 0% 的灰色空条，而不是不渲染，避免行高跳动。

## 反例

错误：口径搞反（传 78 而组件要 0~1），进度条永远是满格。

```tsx
// 错误：0.78 与 78 的口径必须先确认
const config = { percent: 78, width: 120, height: 10 }
```

错误：在微型进度图里塞百分比文字，小尺寸下显示为乱码块。

```tsx
// 错误：文字应放在相邻的表格列
const config = { percent: 0.78, label: { text: '78%' }, width: 80, height: 10 }
```

## 示例

```tsx
import { Tiny } from '@ant-design/plots'

// 0~1 口径，超限封顶并标红
const buildConfig = (used: number, total: number) => {
  const ratio = total ? used / total : 0
  return {
    percent: Math.min(ratio, 1),
    width: 120,
    height: 10,
    style: { fill: ratio > 1 ? '#F4664A' : '#5B8FF9' },
    axis: false,
    legend: false,
    animate: false,
  }
}

export default ({ rows }: { rows: any[] }) => (
  <div>
    {rows.map((row) => (
      <div key={row.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>{row.name}</span>
        <Tiny.Progress {...buildConfig(row.used, row.total)} />
        {/* 数值与说明放在文字列，不交给微型图 */}
        <span>{`${row.used} / ${row.total}`}</span>
      </div>
    ))}
  </div>
)
```
