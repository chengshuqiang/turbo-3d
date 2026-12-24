# Ant Design Charts 目录

> 选型索引：先在本文件确认「用哪个」，再打开 `references/<file>.md` 看该条目的完整规范。
> 何时使用、通用规范、代码模板与自检清单见 [SKILL.md](SKILL.md)；本文件只负责"用哪个"，具体写法见对应 reference。

## 使用顺序

1. 在下方分类中按业务意图锁定条目。
2. 打开该条目对应的 `references/<file>.md`，按"用途 / 何时使用 / 关键 API / 使用规范 / 反例 / 示例"实施。
3. 完成后对照 [SKILL.md](SKILL.md) 的自检清单逐条确认。

## G2 配置项：坐标轴、交互与外观

| 组件 / API                     | 用途摘要                                                                           | 文件                                        |
| ------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------- |
| `animate`                      | 动画开关与类型，如 { enter: { type: 'growInX' } }                                  | [animate.md](references/animate.md)         |
| `autoFit` / `height` / `width` | autoFit: true 配合容器自适应                                                       | [auto-fit.md](references/auto-fit.md)       |
| `axis`                         | 2.x 统一坐标轴配置：axis: { x: { labelAutoRotate: true }, y: { title: '销售额' } } | [axis.md](references/axis.md)               |
| `interaction`                  | 鼠标/触摸交互，如 { tooltip: { crosshairs: true }, brushXHighlight: true }         | [interaction.md](references/interaction.md) |
| `legend` / `tooltip`           | 图例位置与提示框内容                                                               | [legend.md](references/legend.md)           |
| `slider` / `scrollbar`         | 时间轴缩略滑块 / 横向滚动条，用于类目多或时间跨度长                                | [slider.md](references/slider.md)           |
| `theme`                        | 内置主题切换，按 { type: 'classic' } / { type: 'classicDark' } 切换整套配色与字号  | [theme.md](references/theme.md)             |

## 高级组合

| 组件 / API    | 用途摘要                                                          | 文件                                        |
| ------------- | ----------------------------------------------------------------- | ------------------------------------------- |
| `annotations` | 目标线、异常区间、关键事件文本标注                                | [annotations.md](references/annotations.md) |
| `Chart`       | 需要 G2 原生 spec（plots 未封装的图形）时用，直接写 mark + encode | [chart.md](references/chart.md)             |
| `Mix`         | 多图层叠加（柱 + 线同轴），子图配置并列传入                       | [mix.md](references/mix.md)                 |
| `transform`   | 数据变换数组，如 binX 分箱、normalizeY 归一化、dodgeX 分组错位    | [transform.md](references/transform.md)     |

## 包选择

| 组件 / API           | 用途摘要                                                                                               | 文件                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `@ant-design/charts` | 同一页面既要统计图又要关系图/地图，且不介意体积时用聚合包                                              | [ant-design-charts.md](references/ant-design-charts.md) |
| `@ant-design/graphs` | 关系、流程、组织架构类可视化，数据是 nodes + edges 结构                                                | [ant-design-graphs.md](references/ant-design-graphs.md) |
| `@ant-design/maps`   | 地理分布、轨迹、区域热力，需要行政区划或经纬度数据                                                     | [ant-design-maps.md](references/ant-design-maps.md)     |
| `@ant-design/plots`  | 统计图（趋势、对比、占比、分布）默认选它，具名导入需要的图，如 import { Line } from '@ant-design/plots | [ant-design-plots.md](references/ant-design-plots.md)   |

## 对比类图表

| 组件 / API  | 用途摘要                                        | 文件                                      |
| ----------- | ----------------------------------------------- | ----------------------------------------- |
| `Area`      | 强调累计量或堆叠总量随时间变化                  | [area.md](references/area.md)             |
| `Bar`       | 类目名长、类目多时首选横向条形                  | [bar.md](references/bar.md)               |
| `Bullet`    | 单类目"目标 vs 实际"完成度，目标值单独一列数据  | [bullet.md](references/bullet.md)         |
| `Column`    | 离散类别比大小                                  | [column.md](references/column.md)         |
| `DualAxes`  | 两个量纲不同的指标共图（金额 vs 同比）          | [dual-axes.md](references/dual-axes.md)   |
| `Line`      | 连续时间趋势首选                                | [line.md](references/line.md)             |
| `RadialBar` | 玉玦图，排名 + 占比双语义，类目控制在 10 个以内 | [radial-bar.md](references/radial-bar.md) |
| `Waterfall` | 增减拆解（收入 − 成本 = 利润）                  | [waterfall.md](references/waterfall.md)   |

## 分布类图表

| 组件 / API  | 用途摘要                                                   | 文件                                      |
| ----------- | ---------------------------------------------------------- | ----------------------------------------- |
| `Box`       | 分组分布对比（中位数、四分位、离群值）                     | [box.md](references/box.md)               |
| `Heatmap`   | 二维矩阵密度（时间 × 星期、指标 × 维度），颜色绑定数值字段 | [heatmap.md](references/heatmap.md)       |
| `Histogram` | 单变量分布，必须显式指定分箱（bin）                        | [histogram.md](references/histogram.md)   |
| `Scatter`   | 两个连续变量的相关性、离群点                               | [scatter.md](references/scatter.md)       |
| `Violin`    | 需要看分布形状（多峰）时的分组对比                         | [violin.md](references/violin.md)         |
| `WordCloud` | 词频概览、标签云                                           | [word-cloud.md](references/word-cloud.md) |

## 地图（@ant-design/maps）

| 组件 / API      | 用途摘要                                           | 文件                                              |
| --------------- | -------------------------------------------------- | ------------------------------------------------- |
| `BubbleMap`     | 点位气泡，气泡大小绑定指标，最大值要设上限避免遮挡 | [bubble-map.md](references/bubble-map.md)         |
| `ChoroplethMap` | 行政区划分级统计                                   | [choropleth-map.md](references/choropleth-map.md) |
| `Heatmap`       | 经纬度热力密度，需要带坐标的明细数据               | [heatmap-1.md](references/heatmap-1.md)           |
| `PathMap`       | 轨迹、路线，数据是有序点序列                       | [path-map.md](references/path-map.md)             |

## 占比类图表

| 组件 / API      | 用途摘要                                          | 文件                                              |
| --------------- | ------------------------------------------------- | ------------------------------------------------- |
| `Chord`         | 多对多流向强度（来源→去向矩阵）                   | [chord.md](references/chord.md)                   |
| `CirclePacking` | 层级数据的占比（父节点包住子节点）                | [circle-packing.md](references/circle-packing.md) |
| `Liquid`        | 单一百分比水位（达标率、容量占用）                | [liquid.md](references/liquid.md)                 |
| `Pie`           | 占比图，类别 ≤ 6                                  | [pie.md](references/pie.md)                       |
| `Rose`          | 玫瑰图：角度表占比、半径表量级，类目 ≤ 8 且先排序 | [rose.md](references/rose.md)                     |
| `Sunburst`      | 两层以上层级占比，需要下钻观感                    | [sunburst.md](references/sunburst.md)             |
| `Treemap`       | 类目较多且带层级的面积占比                        | [treemap.md](references/treemap.md)               |
| `Venn`          | 2~3 个集合的交集大小                              | [venn.md](references/venn.md)                     |

## G2 配置项：数据与图形映射

| 组件 / API                    | 用途摘要                                                    | 文件                                        |
| ----------------------------- | ----------------------------------------------------------- | ------------------------------------------- |
| `colorField`                  | 分系列字段（2.x）                                           | [color-field.md](references/color-field.md) |
| `data`                        | 图表唯一数据源，对象数组                                    | [data.md](references/data.md)               |
| `scale`                       | 比例尺，固定色板 scale.color.range、锁定值域 scale.y.domain | [scale.md](references/scale.md)             |
| `shapeField` / `sizeField`    | 形状 / 大小映射，用于散点、气泡区分系列与量级               | [shape-field.md](references/shape-field.md) |
| `stack` / `group` / `percent` | 堆叠 / 分组 / 百分比，三者互斥                              | [stack.md](references/stack.md)             |
| `xField` / `yField`           | 维度 / 指标字段名，必须与 data 的 key 完全一致              | [x-field.md](references/x-field.md)         |

## 关系图（@ant-design/graphs）

| 组件 / API               | 用途摘要                                                        | 文件                                                                  |
| ------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `DecompositionTreeGraph` | 指标分解树：data 传单根节点逐层拆解总量，节点显示数值与占比     | [decomposition-tree-graph.md](references/decomposition-tree-graph.md) |
| `FishboneDiagram`        | 因果分析（人、机、料、法、环）                                  | [fishbone-diagram.md](references/fishbone-diagram.md)                 |
| `FlowGraph`              | 流程编排、审批链路，节点有明确上下游方向                        | [flow-graph.md](references/flow-graph.md)                             |
| `Graph`                  | 通用关系图，data 传 nodes / edges，样式通过配置项与节点字段映射 | [graph.md](references/graph.md)                                       |
| `IndentedTree`           | 目录、分类、长文本层级                                          | [indented-tree.md](references/indented-tree.md)                       |
| `MindMap`                | 需要交互折叠/展开的思维导图                                     | [mind-map-1.md](references/mind-map-1.md)                             |
| `OrganizationGraph`      | 组织架构、上下级树，节点字段需标明上级引用                      | [organization-graph.md](references/organization-graph.md)             |
| `RadialTreeGraph`        | 放射状树，展示层级但节点较多                                    | [radial-tree-graph.md](references/radial-tree-graph.md)               |

## 流程与指标类图表

| 组件 / API                | 用途摘要                                                            | 文件                                            |
| ------------------------- | ------------------------------------------------------------------- | ----------------------------------------------- |
| `Funnel`                  | 转化漏斗，xField 为阶段名、yField 为数值，阶段必须按业务顺序传入    | [funnel.md](references/funnel.md)               |
| `Gauge`                   | 单一指标达成率                                                      | [gauge.md](references/gauge.md)                 |
| `Radar`                   | 多维度评分对比，维度 5~8 个                                         | [radar.md](references/radar.md)                 |
| `Tiny.Column`             | 行内周期对比（近 7 天波动）                                         | [tiny-column.md](references/tiny-column.md)     |
| `Tiny.Line` / `Tiny.Area` | 表格单元格、卡片内嵌微型趋势，尺寸 60~120px，关闭坐标轴、图例与动画 | [tiny-line.md](references/tiny-line.md)         |
| `Tiny.Progress`           | 列表行内完成度、配额占用                                            | [tiny-progress.md](references/tiny-progress.md) |
| `Tiny.Ring`               | 卡片角标、指标占比迷你环                                            | [tiny-ring.md](references/tiny-ring.md)         |

## 关系类图表

| 组件 / API | 用途摘要                                                        | 文件                                  |
| ---------- | --------------------------------------------------------------- | ------------------------------------- |
| `MindMap`  | plots 版思维导图，纯展示层级                                    | [mind-map.md](references/mind-map.md) |
| `Network`  | 关系网络、社群结构，控制节点数与边密度                          | [network.md](references/network.md)   |
| `Sankey`   | 流向与转化拆解，数据为 nodes + links（source / target / value） | [sankey.md](references/sankey.md)     |
