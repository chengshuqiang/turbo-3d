---
name: ant-design-charts
title: Ant Design Charts
package: '@ant-design/charts'
version: 2.x
description: Ant Design Charts 开发规范：Line/Area/Column/Bar/Pie/Scatter/Radar/DualAxes/Heatmap/WordCloud 等统计图表、Graph/FlowGraph/OrganizationGraph 等关系图、ChoroplethMap/BubbleMap 等地图的选型与写法约束，G2 5 配置项（xField/yField/colorField/shapeField/sizeField/transform/scale/axis/legend/tooltip/interaction/annotations/theme/animate）、1.x 与 2.x 差异、响应式与大数据性能、主题与 SSR。当项目依赖 @ant-design/charts 或 @ant-design/plots，需要选图、写配置或排查图表空白时使用。
tags: [charts, react, visualization, components]
docs: https://ant-design-charts.antgroup.com/
---

# Ant Design Charts 开发规范

本文规定"什么时候用哪个图、配置怎么写、什么不能写"。未列出的属性以安装版本官方文档为准，不要凭记忆补参数。

## 适用场景

- 项目已安装 `@ant-design/charts` / `@ant-design/plots` / `@ant-design/graphs` / `@ant-design/maps`，需要新增或改造图表。
- 需要按业务意图选图：趋势、对比、占比、分布、关系、流程、地理。
- 需要把接口数据映射为 `data` + `xField` / `yField` / `colorField` 配置。
- 图表空白、尺寸为 0、系列不分组、坐标轴缺失、弹窗内不显示等问题的排查。
- 需要处理大数据量、暗色主题、响应式容器、SSR 或表格内迷你图。

## 使用流程

1. 先确认项目安装的包与主版本（查 `package.json` 与 lock 文件），不同大版本的 API 不通用。
2. 在本 skill 的 [index.md](index.md) 按业务意图锁定条目，再打开对应的 `references/<file>.md`，不要一次性读全部。
3. 按该条目的"关键 API / 使用规范"写代码；属性名、事件名、导出名以安装版本的官方文档为准，不凭记忆补参数。
4. 完成后逐条对照本文件"自检清单"，并跑项目自身的类型检查、Lint 与构建。

## 通用规范

1. **先定包，再定图**：日常统计图只用 `@ant-design/plots`；`@ant-design/charts` 是聚合包（plots + graphs + maps），体积大，只在同一处同时需要关系图/地图时用；关系图用 `@ant-design/graphs`，地理图用 `@ant-design/maps`。
2. **先确认版本，再写配置**：`@ant-design/charts` 2.x 基于 G2 5，与 1.x（G2Plot）**不兼容**。仓库内锁定 charts / plots / graphs / maps 版本并保持一致；写配置前先看 `package.json` 或 lock 文件。
3. **一套 API 不混写**：系列分组 2.x 推荐 `colorField`（同时映射颜色通道，部分图表仍兼容 `seriesField`）、1.x 用 `seriesField`；坐标轴 2.x 统一为 `axis`、1.x 为 `xAxis` / `yAxis`。同一文件内只保留一套，具体兼容性以安装版本文档为准。
4. **数据形态固定**：传入的是对象数组，维度字段为 string、指标字段为 number；接口返回的字符串数字只在**绘图指标字段**上显式转换，id、编码等标识字段保持字符串；缺失值用 `null` 而不是 `0`，否则折线被拉到基线。
5. **config 必须稳定**：配置对象用 `useMemo` 或模块级常量缓存，依赖只放真正变化的数据与主题；禁止在 render 内联新建配置对象，否则每次交互全量重绘。
6. **容器必须有确定高度**：`autoFit` 依赖父容器尺寸，父级 `height: 0` 或容器未渲染时图表空白。图表外层显式给 `height`，或用 flex 让容器拿到高度。
7. **性能兜底**：单图数据 > 1 万点先聚合（`transform: [{ type: 'binX' }]`）或关闭动画；看板一屏多图时关闭 `animate`；切页即卸载图表组件。
8. **主题走图表自己的入口**：antd 的 `ConfigProvider` 不影响图表；暗色用 `theme: { type: 'classicDark' }`，品牌色用 `scale.color.range` 固定色板，保证同页多图配色一致。
9. **SSR 与延迟渲染**：图表依赖 canvas/DOM，只能客户端渲染（动态导入或挂载后再渲染）；弹窗、抽屉、隐藏 Tab 内必须先让容器可见再渲染图表。
10. **可读性与兜底**：每个图表写明标题与单位（`axis.y.title`）；空数据渲染空状态文案而不是白块；加载中给骨架，不要让用户误判为无数据。

## 组件 / API 目录

共 65 个条目，已拆分为 `references/` 下的单文件：**先读 [index.md](index.md) 选型，再按需打开对应文件**，不要一次性读取全部。

| 分类                          | 条目数 |
| ----------------------------- | ------ |
| 包选择                        | 4      |
| 对比类图表                    | 8      |
| 占比类图表                    | 8      |
| 分布类图表                    | 6      |
| 关系类图表                    | 3      |
| 流程与指标类图表              | 7      |
| 高级组合                      | 4      |
| 关系图（@ant-design/graphs）  | 8      |
| 地图（@ant-design/maps）      | 4      |
| G2 配置项：数据与图形映射     | 6      |
| G2 配置项：坐标轴、交互与外观 | 7      |

完整清单与文件映射见 [index.md](index.md)。

## 代码模板

```tsx
// 趋势图：配置 memo 化、暗色主题、大数据聚合、空数据兜底
import { Line } from '@ant-design/plots'
import { Empty, Skeleton } from 'antd'
import { useMemo } from 'react'

interface Row {
  date: string
  value: number
  type: string
}

export function TrendChart({
  data,
  dark,
  loading,
}: {
  data: Row[]
  dark: boolean
  loading: boolean
}) {
  const config = useMemo(
    () => ({
      data,
      xField: 'date', // 维度：时间
      yField: 'value', // 指标：数值
      colorField: 'type', // 2.x 分系列字段（1.x 用 seriesField；一份配置只保留一种分组键）
      shapeField: 'smooth', // 平滑曲线：2.x 用 shapeField，以安装版本为准
      axis: { x: { labelAutoRotate: true }, y: { title: '销售额（元）' } },
      tooltip: { title: 'date' },
      theme: { type: dark ? 'classicDark' : 'classic' },
      animate: data.length > 10000 ? false : { enter: { type: 'growInX' } },
    }),
    [data, dark],
  )

  if (loading) return <Skeleton active style={{ height: 320 }} />
  if (!data.length) return <Empty description="暂无数据" style={{ height: 320 }} />

  // 容器必须有确定高度，否则 autoFit 得到 0 高度
  return (
    <div style={{ height: 320 }}>
      <Line {...config} />
    </div>
  )
}
```

```tsx
// 双轴 + 百分比堆叠：DualAxes 左右轴各挂一个字段，堆叠用 percent 而非手算
import { Column, DualAxes } from '@ant-design/plots';

<Column data={rows} xField="month" yField="amount" colorField="region" percent />

<DualAxes
  data={rows}
  xField="month"
  children={[
    { type: 'column', yField: 'amount' },  // 子图结构以安装版本官方示例为准
    { type: 'line', yField: 'rate' },
  ]}
/>
```

## 常见错误对照

| 现象                       | 根因                                       | 正确做法                                                           |
| -------------------------- | ------------------------------------------ | ------------------------------------------------------------------ |
| 图表完全不渲染、高度塌陷   | 父容器无高度或未渲染                       | 外层显式 `height`，隐藏容器先显示再渲染                            |
| 多系列没有分色，全是一条线 | 未写分组字段，或分组字段名与 `data` 不一致 | 2.x 用 `colorField`、1.x 用 `seriesField`，并确认字段存在于 `data` |
| 坐标轴不显示、标题丢失     | 2.x 写了 `xAxis` / `yAxis`                 | 改为 `axis: { x, y }`                                              |
| 弹窗 / 抽屉打开后空白      | 渲染时容器尺寸为 0                         | 打开后再挂载图表，或用 ref 调 `forceFit()`                         |
| 每次 hover 都卡顿          | config 在 render 内联重建                  | `useMemo` 缓存，依赖只放 data 与 theme                             |
| 折线出现断崖               | 缺值被填成 `0`                             | 缺失值用 `null`，或在 `transform` 中过滤                           |
| 暗色模式下图表仍是白底     | 只切了 antd 主题                           | 图表单独配置 `theme: { type: 'classicDark' }`                      |
| 大数据图崩溃 / 白屏        | 单图数万点 + 动画                          | `transform: [{ type: 'binX' }]` 聚合并关闭 `animate`               |
| 地图区域全空               | 行政区名称与 GeoJSON 不一致                | 先对齐名称字段，再渲染                                             |
| 类型报错、属性不存在       | charts 与 plots 版本不一致                 | 统一锁版本，按对应版本文档写配置                                   |

## 自检清单

- [ ] 已确认项目使用 1.x 还是 2.x，且配置只出现一套 API（`colorField` 与 `axis` 不混 1.x 写法）
- [ ] 只安装了实际需要的包（plots / graphs / maps，或聚合包）
- [ ] 图表容器有确定高度，`autoFit` 实际生效
- [ ] config 与数据已 memo 化，切换主题/数据不会重建无关对象
- [ ] 指标有单位、标题，空数据有空状态
- [ ] 超过 1 万点已聚合或关闭动画，看板多图已评估渲染成本
- [ ] 暗色 / 品牌色通过图表 `theme` 与 `scale.color.range` 配置，未依赖 CSS 反色
- [ ] SSR 场景已确认图表只在客户端渲染
