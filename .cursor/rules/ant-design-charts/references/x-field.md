---
skill: ant-design-charts
title: xField
category: G2 配置项：数据与图形映射
names: [xField, yField]
summary: 指定横纵轴对应的字段名，必须与 data 的 key 完全一致，拼错即空白图
---

# `xField` / `yField`

> 返回目录：[index.md](../index.md)

## 用途

`xField` / `yField` 是最基础的字段映射：把 `data` 里哪个 key 放到横轴、哪个放到纵轴。它们决定了图表"画的是什么"，其余配置（颜色、大小、形状）都建立在这两个主编码之上。字段名必须与数据对象上的 key 完全一致，包括大小写与下划线——拼错不会报错，只会得到一张空白图。

## 何时使用 / 何时不用

- 用：任何统计图都必须指定这两个字段（极坐标图同样是角度/半径两个字段）。
- 用：字段名与业务名不一致时，在数据入口做一次映射，而不是改字段名到图表配置里。
- 用：需要交换横纵维度时改这两个字段，而不是改数据。
- 不用：关系图（`nodes` / `edges`）与地图（经纬度）使用各自的专用字段，不属于这里的 `xField` / `yField` 语义。
- 不用：想通过 `yField` 传聚合后的字符串（"120万"），必须传数值字段，格式化交给 `axis.labelFormatter`。

## 关键配置

| 配置项       | 说明与取值                                | 默认值或注意事项                                |
| ------------ | ----------------------------------------- | ----------------------------------------------- |
| `xField`     | 横轴字段名（字符串）                      | 也可传函数/数组，写法随版本而定，以安装版本为准 |
| `yField`     | 纵轴字段名（字符串）                      | 必须是数值字段，字符串会被当类目                |
| 字段类型     | 维度（类目/时间） / 指标（数值）          | 维度放 `xField`、指标放 `yField` 是常规约定     |
| 2.x 组合字段 | `colorField` / `sizeField` / `shapeField` | 与 `xField` / `yField` 并列，共同构成映射       |
| 1.x 对应写法 | 同名，但常与 `seriesField` 搭配           | 1.x 分组用 `seriesField`，2.x 用 `colorField`   |
| 特殊图种     | `Pie` 用 `angleField` + `colorField`      | 饼图没有横纵轴，用角度字段代替                  |

## 使用规范

1. 字段名拼错不报错只出空白图，接新接口时先打印 `Object.keys(data[0])` 核对一次。
2. `yField` 必须是 `number`：接口返回 `"120"` 字符串时，纵轴会变成类目轴，点会均匀分布。
3. 时间字段统一成字符串或时间戳，并在传入前排序，否则折线会自己交叉。
4. 不要用 `yField` 指向聚合后的展示字符串（带"万""%"），格式化的职责在 `axis.labelFormatter`。
5. 交换维度改字段映射，不要改数据；反之亦然，混着改最难排查。
6. 饼图、雷达图等极坐标图不支持 `xField` / `yField` 语义，改用各自的专用字段。
7. 2.x 用 `colorField` 分组，1.x 用 `seriesField`；只改 `xField` / `yField` 而漏改分组字段，会得到单系列图。

## 反例

错误：字段名拼错（大小写不一致），得到空白图。

```tsx
// 错误：数据里是 orderAmount，配置写成 orderamount
const config = { data, xField: 'month', yField: 'orderamount' }
```

错误：`yField` 指向字符串数字，纵轴退化成类目轴。

```tsx
// 错误：value 是 "120" 字符串
const config = { data: [{ month: '1月', value: '120' }], xField: 'month', yField: 'value' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

export default ({ raw }: { raw: any[] }) => {
  // 在数据入口统一字段名，配置里只引用稳定字段
  const data = useMemo(
    () => raw.map((item) => ({ date: item.stat_date, amount: Number(item.amount) })),
    [raw],
  )

  const config = useMemo(
    () => ({
      data,
      // 字段名与 data 的 key 完全一致
      xField: 'date',
      yField: 'amount',
      // 格式化只影响显示，不改变字段类型
      axis: {
        y: { title: '金额（元）', labelFormatter: (v: number) => `${(v / 10000).toFixed(1)}万` },
      },
    }),
    [data],
  )

  return <Line {...config} />
}
```
