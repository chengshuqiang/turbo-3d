---
skill: ant-design-charts
title: data
category: G2 配置项：数据与图形映射
names: [data]
summary: 图表的唯一数据源，通常是对象数组，字段名即后续映射依据
---

# `data`

> 返回目录：[index.md](../index.md)

## 用途

`data` 是所有图表组件的第一配置项，决定画什么。它通常是一个对象数组，每个元素是一条记录，记录的 key 就是后续 `xField` / `yField` / `colorField` 可以引用的字段名。关系图与地图的数据结构不同：关系图是 `{ nodes, edges }`，地图是带经纬度的明细或 GeoJSON。数据形态一旦不对，配置再正确也只会得到空白图。

## 何时使用 / 何时不用

- 用：任何图表都必须提供 `data`，没有它图表只画坐标系。
- 用：需要在客户端做分箱、归一化、排序时，把原始明细直接传入，交给 `transform`。
- 用：字段名需要与后端对齐时，建议在数据入口做一次映射，而不是改所有配置项。
- 不用：把已经聚合好的结果再拼回明细，聚合应该在数据侧一次完成。
- 不用：把分页数据拼成整表传给图表，性能和语义都会失控。
- 不用：把多张图的数据塞进同一个 `data`，每张图应各自持有自己的数据。

## 关键配置

| 配置项      | 说明与取值                                       | 默认值或注意事项                                 |
| ----------- | ------------------------------------------------ | ------------------------------------------------ |
| `data`      | 对象数组（统计图）/ `{ nodes, edges }`（关系图） | 结构错误通常无报错，只得到空画布                 |
| 字段名      | 与 `xField` / `yField` / `colorField` 对应       | 大小写、下划线必须完全一致                       |
| 时间字段    | 字符串（`YYYY-MM-DD`）或时间戳                   | 混用两种格式会导致排序错乱                       |
| 数值字段    | `number` 类型                                    | 后端返回字符串数字时先转换，否则比例尺按类目处理 |
| `data` 引用 | 保持引用稳定                                     | 每次 render 新建数组会触发全量重绘               |
| `transform` | 数据在渲染管线内变换                             | 优先用它替代手工预处理循环                       |

## 使用规范

1. 字段名拼错不会报错，只会得到空白图；接新接口时先打印 `Object.keys(data[0])` 核对。
2. 数值字段必须是 `number`：字符串 `"120"` 会被当成类目，纵轴变成等距刻度。
3. 时间字段统一成一种格式，字符串与时间戳混用会让排序与刻度错乱。
4. 不要在组件里深拷贝大数组（`JSON.parse(JSON.stringify())`），几万条会直接卡住主线程。
5. `data` 引用要稳定：用 `useMemo` 或状态保存，避免每次 render 新建数组触发重绘。
6. 明细数据优先配合 `transform`（分箱、归一化、聚合），而不是在渲染前手写 for 循环。
7. 分页/无限滚动的数据不要拼成整表再画图，图表应基于当前筛选结果的一次完整查询。

## 反例

错误：数值字段是字符串，纵轴变成类目刻度。

```tsx
// 错误：value 来自接口，是 "120" 字符串
const data = [
  { month: '1月', value: '120' },
  { month: '2月', value: '95' },
]
```

错误：每次 render 新建数组，图表反复重绘。

```tsx
// 错误：配置对象与数据都在 render 内新建
const config = { data: raw.filter((d) => d.type === type), xField: 'date', yField: 'value' }
```

## 示例

```tsx
import { useMemo } from 'react'
import { Line } from '@ant-design/plots'

export default ({ raw }: { raw: any[] }) => {
  const data = useMemo(
    () =>
      raw.map((item) => ({
        // 时间统一成字符串，数值强制转 number
        date: String(item.stat_date).slice(0, 10),
        value: Number(item.amount) || 0,
        channel: item.channel_name,
      })),
    [raw],
  )

  const config = useMemo(
    () => ({ data, xField: 'date', yField: 'value', colorField: 'channel', autoFit: true }),
    [data],
  )

  return <Line {...config} />
}
```
