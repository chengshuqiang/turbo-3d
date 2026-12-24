---
skill: ant-design-charts
title: ChoroplethMap
category: 地图（@ant-design/maps）
names: [ChoroplethMap]
summary: 行政区划分级设色地图，区域名称必须与 GeoJSON 属性严格对齐
---

# `ChoroplethMap`

> 返回目录：[index.md](../index.md)

## 用途

`ChoroplethMap` 按行政区划（省、市、区县）填充颜色来表达统计指标高低，视觉形态是"地图色块 + 分级色阶"。它与点位图的区别在于不依赖经纬度，而是靠区域标识把业务数据 join 到 GeoJSON 的多边形上。适合指标天然按行政区汇总的场景。

## 何时使用 / 何时不用

- 用：指标按行政区统计（各省销售额、各市覆盖率），需要看空间聚集。
- 用：需要展示区域间的相对高低，而不是精确定量比较。
- 用：分级设色的分档语义清晰（差/中/好），且能在图例里说明。
- 不用：只需要按省份排名或比较数值，用 `Bar`，色块无法精确读数。
- 不用：点位级明细分布，改用 `BubbleMap` 或 `Heatmap`。
- 不用：区域名称与 GeoJSON 无法对齐且无法清洗时，先解决数据再画图。

## 关键配置

| 配置项                | 说明与取值         | 默认值或注意事项                                |
| --------------------- | ------------------ | ----------------------------------------------- |
| `data`                | 业务区域数据       | 区域标识字段需与 GeoJSON `properties` 可 join   |
| `colorField`          | 分级设色的数值字段 | 必须配合 `scale.color` 分档或色带               |
| `nameField` / join 键 | 区域名称或编码字段 | 键名与 GeoJSON 属性必须完全一致，以安装版本为准 |
| `scale.color`         | 色带或分段阈值     | 连续色带易误读，建议显式分段                    |
| `legend`              | 分级图例           | 必须显示，否则色块含义不明                      |

## 使用规范

1. 先做名称清洗：把"北京 / 北京市 / 北京省"统一成与 GeoJSON 一致的写法，这一步没做就会出现整片空白。
2. join 命中率要打印出来看，前端 join 失败通常不报错，只是地图全灰。
3. 分级不要超过 5~7 档，档位过多时人眼分辨不出相邻色的差异。
4. 缺失数据与 0 值必须用不同颜色（缺失浅灰、0 用最低档色），否则会得出错误结论。
5. 图例必须写清分档边界与单位；只给色带不给数值等于没有图例。
6. 容器高度不低于 400px，行政区块多时太低会让小块区域不可点选。
7. GeoJSON 是额外网络请求，需要加载态与失败兜底，SSR 场景仅客户端渲染。

## 反例

错误：数据写"北京"，GeoJSON 里是"北京市"，地图整片空白。

```tsx
// 错误：名称未清洗，join 静默失败
const config = { data: [{ province: '北京', value: 320 }], colorField: 'value' }
```

错误：缺失数据用最低档色，读者以为该区域指标为 0。

```tsx
// 错误：缺失与 0 值同色，结论被扭曲
const config = { data, colorField: 'value', scale: { color: { range: ['#EEF3FF', '#0E4CB3'] } } }
```

## 示例

```tsx
import { useMemo } from 'react'
import { ChoroplethMap } from '@ant-design/maps'

export default ({ regions }: { regions: any[] }) => {
  const config = useMemo(
    () => ({
      // 区域名需与 GeoJSON 的 properties.name 完全一致
      data: regions.map((r) => ({ ...r, name: r.name.replace('省', '') })),
      colorField: 'value',
      // 显式分档，避免连续色带难以读数
      scale: {
        color: {
          range: ['#EEF3FF', '#9DBBFF', '#5B8FF9', '#2F5FD0', '#0E2F7A'],
        },
      },
      legend: { position: 'bottom' },
      autoFit: true,
    }),
    [regions],
  )

  return (
    <div style={{ width: '100%', height: 480 }}>
      <ChoroplethMap {...config} />
    </div>
  )
}
```
