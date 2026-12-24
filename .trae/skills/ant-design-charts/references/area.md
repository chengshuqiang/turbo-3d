---
skill: ant-design-charts
title: Area
category: 对比类图表
names: [Area]
summary: 用面积强调总量或堆叠总量随时间的变化，多系列时看构成
---

# `Area`

> 返回目录：[index.md](../index.md)

## 用途

面积图在折线的基础上把折线与基线之间填充，视觉重心从"变化率"转到"总量大小"，适合表达累计量、容量占用、总盘随时间的涨落。数据形态与 `Line` 相同：一个时间/有序维度字段 + 一个数值字段，多系列再加一个分系列字段。多系列时堆叠可以同时读出总量与构成。

## 何时使用 / 何时不用

- 用：看总量随时间的绝对规模变化（GMV、活跃用户总量）。
- 用：多系列堆叠后既要总量又要各系列贡献，写 `stack: true`。
- 用：占比构成随时间变化，用百分比堆叠（`percent` 或 `normalizeY`）。
- 用：只有 1~3 个系列，面积填充不会互相遮挡。
- 不用：系列超过 5 条，堆叠后中间层几乎无法读数，改用 `Line` 或 `Column`。
- 不用：只关心拐点与速率，`Line` 更准确，面积会夸大视觉差异。
- 不用：口径不可加总的指标（转化率、客单价、比率类）禁止堆叠。

## 关键配置

| 配置项              | 说明与取值          | 默认值或注意事项                                             |
| ------------------- | ------------------- | ------------------------------------------------------------ |
| `xField` / `yField` | 时间维度 / 数值指标 | 时间字段需先格式化为字符串或时间戳                           |
| `colorField`        | 2.x 分系列字段      | 1.x 为 `seriesField`；2.x 推荐 `colorField`                  |
| `stack`             | `true` 开启堆叠     | 与 `percent`、分组互斥，不要同时写                           |
| `percent`           | 百分比堆叠          | 等价于 `transform: [{ type: 'normalizeY' }]`，以安装版本为准 |
| `area.style`        | 填充透明度、渐变    | 多系列时降低填充不透明度，避免上层完全遮住下层               |
| `axis.y`            | 轴标题、值域        | 2.x 统一轴配置；1.x 用 `yAxis`                               |
| `scale.y.domain`    | 锁定 y 值域         | 动态数据不锁域时，纵轴跳动会让人误判趋势                     |

## 使用规范

1. 系列数控制在 5 条以内；超过就换 `Line`（无填充）或改成小多图。
2. 堆叠前确认指标可加总：人数、金额、订单量可以，转化率、均价、百分比不行。
3. 多系列面积把填充不透明度调到 0.6 以下，否则上层完全遮住下层，看起来像少了系列。
4. 需要看构成的相对占比时用百分比堆叠，不要自己算完百分比再堆叠原始值。
5. `scale.y.domain` 显式锁定（如从 0 开始），避免截断纵轴放大波动造成误导。
6. 2.x 用 `colorField` + `axis`，1.x 用 `seriesField` + `xAxis`/`yAxis`，同一份代码里不要混。
7. 面积图在容器高度低于 200px 时填充会很扁，趋势读不出来，此时直接用 `Tiny.Area` 或 `Line`。

## 反例

错误：把不可加总的比率堆叠，总量没有业务含义。

```tsx
// 错误：转化率堆叠后的"总面积"毫无意义
const config = {
  data,
  xField: 'date',
  yField: 'conversionRate',
  colorField: 'channel',
  stack: true,
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Area } from '@ant-design/plots'

export default ({ data }: { data: any[] }) => {
  const config = useMemo(
    () => ({
      data,
      xField: 'date',
      yField: 'amount',
      colorField: 'channel',
      stack: true,
      // 半透明填充，保证下层系列可见
      style: { fillOpacity: 0.6 },
      axis: {
        y: { title: '金额（万元）' },
        x: { labelAutoRotate: true },
      },
      // 锁定值域，避免筛选后纵轴跳动
      scale: { y: { domain: [0, 500] } },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: '100%', height: 320 }}>
      <Area {...config} />
    </div>
  )
}
```
