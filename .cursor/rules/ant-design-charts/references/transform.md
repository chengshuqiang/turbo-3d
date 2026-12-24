---
skill: ant-design-charts
title: transform
category: 高级组合
names: [transform]
summary: 渲染管线内的数据变换数组，按顺序执行分箱、归一化、分组错位等处理
---

# `transform`

> 返回目录：[index.md](../index.md)

## 用途

`transform` 是 2.x（G2 5）的数据变换配置，接收一个数组，每项是一个变换描述，例如 `binX`（按 x 分箱）、`normalizeY`（y 归一化）、`dodgeX`（同组错位）。数组顺序即执行顺序，变换结果直接进入绘制，不改变你传入的 `data` 引用。它把"为画图而做的数据加工"从业务代码收回到图表配置里。

## 何时使用 / 何时不用

- 用：直方图分箱（`binX`），避免手工分段。
- 用：百分比堆叠（`normalizeY`），替代手算百分比。
- 用：分组柱状图的并排排布（`dodgeX`），替代手写偏移。
- 用：需要在信息量大的散点图上做聚合降采样。
- 不用：变换结果需要复用到表格、导出等其他模块（这类加工应在数据层完成一次）。
- 不用：只需简单排序/过滤，直接在 `data` 侧处理更直观。

## 关键配置

| 配置项                   | 说明与取值               | 默认值或注意事项                                            |
| ------------------------ | ------------------------ | ----------------------------------------------------------- |
| `transform`              | 变换数组，顺序即执行顺序 | 顺序错了结果就错（先分箱再归一化 ≠ 反之）                   |
| `transform[].thresholds` | 分箱数量或阈值（`binX`） | 不写会给默认箱数，不同版本默认值不同                        |
| `transform[].groupBy`    | 分组字段                 | 归一化通常按颜色/分组字段分组                               |
| `transform` 与 `stack`   | 语义重叠                 | `stack` 是快捷开关，`normalizeY` 更细粒度，二者不要叠加使用 |
| 1.x 对应写法             | `adjust` / 预处理数据    | 1.x 用 `adjust` 表达堆叠与错位，2.x 迁移到 `transform`      |

## 使用规范

1. 数组顺序就是执行顺序，先分箱后归一化与相反的语义完全不同，写完要核对一遍链路。
2. 变换名跨版本有变化，升级 G2 大版本时必须回归所有用到 `transform` 的图，以安装版本为准。
3. 不要用 for 循环手工预处理本可交给 `transform` 的数据，既重复又容易与图表口径不一致。
4. `transform` 不改变原始 `data` 引用，但配置对象仍要用 `useMemo` 缓存，否则每次 render 都重算。
5. 不要同时用 `stack` / `percent` 快捷开关和等价的 `transform`，会出现双重归一化。
6. 大数据聚合后要检查 tooltip 显示的是聚合值还是原始值，避免口径混淆。
7. 变换后字段名可能变化（`binX` 会生成区间字段），`xField` / `yField` 要指向变换后的字段。

## 反例

错误：手写循环分箱，却与图表的箱宽口径不一致。

```tsx
// 错误：应该交给 binX，保证分箱与刻度一致
const binned = raw.map((d) => ({ bucket: Math.floor(d.value / 100) * 100 }))
```

错误：既写 `percent` 又写 `normalizeY`，百分比被算两次。

```tsx
// 错误：双重归一化
const config = {
  data,
  xField: 'month',
  yField: 'value',
  colorField: 'channel',
  percent: true,
  transform: [{ type: 'normalizeY' }],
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
      yField: 'value',
      colorField: 'channel',
      transform: [
        // 先按分组归一化，再按 x 错位并排
        { type: 'normalizeY', groupBy: 'x' },
        { type: 'dodgeX' },
      ],
      axis: { y: { title: '占比' } },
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
