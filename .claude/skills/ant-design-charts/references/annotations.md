---
skill: ant-design-charts
title: annotations
category: 高级组合
names: [annotations]
summary: 在图上叠加目标线、异常区间与关键事件文字，补充图形之外的业务语义
---

# `annotations`

> 返回目录：[index.md](../index.md)

## 用途

`annotations` 用来在已绘制好的坐标系上叠加辅助标记：目标线、阈值线、异常区间、关键事件文本。它以数组传入，每一项是一段标注描述，和主图共用同一套坐标与 `scale`，因此标注位置能跟着数据域自动对齐。数据本身仍然只来自 `data`，标注不新增数据点。

## 何时使用 / 何时不用

- 用：目标值、SLA 阈值这类「一条水平或垂直参考线」的场景。
- 用：异常区间需要被框出来（如大促时段、故障窗口）。
- 用：折线图的拐点上需要标一句业务事件（"改版上线"）。
- 不用：需要按维度分组的数据对比，那应该进 `data` 变成系列，而不是画标注。
- 不用：标注数量超过 5 个，图面会变成文字墙，改在正文或 tooltip 里说明。
- 不用：需要读数精度时，标注线只能给位置感，精确值应交给 `label` 或 tooltip。

## 关键配置

| 配置项                  | 说明与取值                                           | 默认值或注意事项                                           |
| ----------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| `annotations`           | 标注数组，逐项渲染                                   | 2.x 写法；1.x 用 `annotations` 之外的 `guideLine` 等旧 API |
| `annotations[].type`    | 标注类型，如 `lineY`、`lineX`、`text`、`region` 系列 | 类型名随 G2 版本演进，以安装版本为准                       |
| `annotations[].data`    | 标注自身的数据数组                                   | 与主图 `data` 分开，不要混用主数据                         |
| `annotations[].style`   | 线条颜色、虚线、文字样式                             | 目标线建议 `lineDash` + 弱化色，别抢主色                   |
| `annotations[].tooltip` | 标注是否响应提示                                     | 多数场景关掉，避免遮挡主图 tooltip                         |

## 使用规范

1. 标注值写常量而不是写死像素坐标，横轴换时间粒度时标注才不会漂移。
2. 一条目标线配一句短文案（"目标 120 万"），文案里的数字要与 tooltip 口径一致。
3. 目标线用次级色 + 虚线，不要用与主系列同色的实线，否则会被读成一条数据。
4. 标注里的数值要和图例、tooltip 保持同一单位，禁止图内写"万"、tooltip 写原始值。
5. 1.x 与 2.x 的标注 API 差异较大，升级时不要照搬旧配置，2.x 以 `annotations` 数组为准。
6. 标注不是数据：不要用标注画"看起来像柱子的线"来伪造数据点。
7. 弹窗内图表尺寸小，标注文案要缩短到 4~6 个字，否则会压住图形。

## 反例

错误：把标注当成数据系列，制造出图上并不存在的柱子。

```tsx
// 错误：用标注线模仿数据，读者无法区分真实值与参考线
const config = {
  data,
  xField: 'month',
  yField: 'value',
  annotations: [
    { type: 'lineY', data: [80, 95, 120], style: { stroke: '#5B8FF9', lineWidth: 12 } },
  ],
}
```

错误：标注用像素坐标，横轴粒度一改就错位。

```tsx
// 错误：绝对位置与数据无关
const config = {
  data,
  xField: 'date',
  yField: 'value',
  annotations: [{ type: 'text', x: 320, y: 80, text: '大促' }],
}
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
      yField: 'gmv',
      annotations: [
        // 目标线：虚线 + 次级色，不抢主系列
        { type: 'lineY', data: [120], style: { stroke: '#BFBFBF', lineDash: [4, 4] } },
        // 关键事件文案，位置绑定某一数据点
        { type: 'text', data: [{ date: '2026-06-18', gmv: 118 }], text: '改版上线' },
      ],
    }),
    [data],
  )

  return <Line {...config} />
}
```
