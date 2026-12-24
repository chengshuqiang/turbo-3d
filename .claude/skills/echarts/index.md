# ECharts 目录

> 选型索引：先在本文件确认「用哪个」，再打开 `references/<file>.md` 看该条目的完整规范。
> 何时使用、通用规范、代码模板与自检清单见 [SKILL.md](SKILL.md)；本文件只负责"用哪个"，具体写法见对应 reference。

## 实例 API

| 组件 / API                                                                      | 用途摘要                                                                                                                          | 文件                                                                                                                                    |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `appendData`                                                                    | 流式/增量追加（监控大屏）                                                                                                         | [append-data.md](references/append-data.md)                                                                                             |
| `convertToPixel` / `convertFromPixel` / `containPixel`                          | 坐标换算做自定义标注与命中判断：convertToPixel({ seriesIndex: 0 }, [x, y])，点击前用 containPixel 判断                            | [convert-to-pixel.md](references/convert-to-pixel.md)                                                                                   |
| `dispatchAction`                                                                | 程序化交互：highlight、showTip、dataZoom、legendSelect 等，需要传 seriesIndex/dataIndex                                           | [dispatch-action.md](references/dispatch-action.md)                                                                                     |
| `dispose()`                                                                     | 组件卸载、路由离开时销毁，释放 canvas、事件与定时器                                                                               | [dispose.md](references/dispose.md)                                                                                                     |
| `echarts.connect` / `disconnect`                                                | 多图联动：给实例设相同 group 再 connect(group)                                                                                    | [echarts-connect.md](references/echarts-connect.md)                                                                                     |
| `echarts.getInstanceByDom` / `registerTheme` / `registerMap` / `getMap`         | 复用实例、注册主题与地图：registerMap('china', geoJson) 后 series.map: 'china'，用 getMap 判断是否已注册避免重复注册              | [echarts-get-instance-by-dom.md](references/echarts-get-instance-by-dom.md)                                                             |
| `echarts.init(dom` / `theme?` / `{ renderer` / `devicePixelRatio` / `locale })` | 创建实例：大数据用 renderer: 'canvas'，需要清晰文本/可选中文字用 'svg                                                             | [echarts-init-dom-theme-renderer-device-pixel-ratio-locale.md](references/echarts-init-dom-theme-renderer-device-pixel-ratio-locale.md) |
| `echarts.use` / `echarts.dispose` / `echarts.graphic`                           | use 在任何 init 之前完成注册                                                                                                      | [echarts-use.md](references/echarts-use.md)                                                                                             |
| `getDataURL` / `getConnectedDataURL`                                            | 导出图片：getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' })                                                     | [get-data-url.md](references/get-data-url.md)                                                                                           |
| `getOption` / `clear`                                                           | getOption 读取当前配置做快照/回填                                                                                                 | [get-option.md](references/get-option.md)                                                                                               |
| `getWidth` / `getHeight` / `getDom`                                             | 读取实例尺寸与容器 DOM，供外部布局计算或绑定原生事件                                                                              | [get-width.md](references/get-width.md)                                                                                                 |
| `on` / `off`                                                                    | 事件绑定                                                                                                                          | [on.md](references/on.md)                                                                                                               |
| `renderToSVGString`                                                             | SSR / Node 生成 SVG 字符串：init(null, null, { renderer: 'svg', ssr: true, width, height }) 后 setOption 再取字符串，务必 dispose | [render-to-svg-string.md](references/render-to-svg-string.md)                                                                           |
| `resize({ width` / `height })`                                                  | 尺寸变化后调用，不传参数则读容器                                                                                                  | [resize-width-height.md](references/resize-width-height.md)                                                                             |
| `setOption(option, opts)`                                                       | 更新配置与数据：notMerge 整体重建、replaceMerge 定向替换、lazyUpdate 延迟刷新                                                     | [set-option-option-opts.md](references/set-option-option-opts.md)                                                                       |
| `showLoading` / `hideLoading`                                                   | 首屏请求未返回时 showLoading('default', { text })，数据到达必须 hideLoading                                                       | [show-loading.md](references/show-loading.md)                                                                                           |

## option 组件：数据与交互

| 组件 / API                                                                             | 用途摘要                                                                                                      | 文件                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `animation` / `animationDuration` / `animationDurationUpdate`                          | 动画开关与时长：实时刷新调短更新动画，SSR 与截图必须设 animation: false，数据量超 animationThreshold 会自动关 | [animation.md](references/animation.md)                       |
| `aria`                                                                                 | 无障碍描述                                                                                                    | [aria.md](references/aria.md)                                 |
| `axisPointer`                                                                          | 多图联动十字准线                                                                                              | [axis-pointer.md](references/axis-pointer.md)                 |
| `brush`                                                                                | 框选联动筛选                                                                                                  | [brush.md](references/brush.md)                               |
| `color` / `colorBy`                                                                    | 全局调色盘：统一改色只改 color 数组，按数据项上色需显式 colorBy: 'data'，数组长度要覆盖系列数                 | [color.md](references/color.md)                               |
| `dataZoom` / `inside` / `slider`                                                       | 长时序/大数据必配                                                                                             | [data-zoom.md](references/data-zoom.md)                       |
| `dataset`                                                                              | 数据与配置分离：source 放二维数组或对象数组，系列用 encode 声明 x/y/seriesName，多图共用同一份数据            | [dataset.md](references/dataset.md)                           |
| `graphic`                                                                              | 静态装饰（标题水印、标注框）                                                                                  | [graphic.md](references/graphic.md)                           |
| `legend`                                                                               | 系列显隐开关                                                                                                  | [legend.md](references/legend.md)                             |
| `markPoint` / `markLine` / `markArea`                                                  | 标注极值、阈值、区间                                                                                          | [mark-point.md](references/mark-point.md)                     |
| `media`                                                                                | 响应式断点                                                                                                    | [media.md](references/media.md)                               |
| `timeline`                                                                             | 同一图表的时间快照播放                                                                                        | [timeline.md](references/timeline.md)                         |
| `title`                                                                                | 图表标题                                                                                                      | [title.md](references/title.md)                               |
| `toolbox`                                                                              | 内置工具                                                                                                      | [toolbox.md](references/toolbox.md)                           |
| `tooltip`                                                                              | 交互读数                                                                                                      | [tooltip.md](references/tooltip.md)                           |
| `transform` / `filter` / `sort` / `boxplot` / `ecStat:regression` / `ecStat:histogram` | 加工放声明式：filter: { dimension: 2, gte: 0 } 过滤异常值，sort 按维排序，ecStat:regression 直接出趋势线      | [transform.md](references/transform.md)                       |
| `universalTransition`                                                                  | 图表间形变过渡（饼图→柱状）                                                                                   | [universal-transition.md](references/universal-transition.md) |
| `visualMap` / `continuous` / `piecewise`                                               | 用颜色/大小编码第三维                                                                                         | [visual-map.md](references/visual-map.md)                     |

## 图表类型：基础（`series.type`）

| 组件 / API      | 用途摘要                               | 文件                                              |
| --------------- | -------------------------------------- | ------------------------------------------------- |
| `bar`           | 离散类目对比                           | [bar.md](references/bar.md)                       |
| `custom`        | 内置类型覆盖不了的图形（甘特、区间带） | [custom.md](references/custom.md)                 |
| `effectScatter` | 强调个别重点点位（告警、实时位置）     | [effect-scatter.md](references/effect-scatter.md) |
| `funnel`        | 转化漏斗                               | [funnel.md](references/funnel.md)                 |
| `gauge`         | 单值完成度/仪表盘                      | [gauge.md](references/gauge.md)                   |
| `line`          | 时序/连续趋势                          | [line.md](references/line.md)                     |
| `pictorialBar`  | 形象化柱（人数、库存）                 | [pictorial-bar.md](references/pictorial-bar.md)   |
| `pie`           | 构成占比，片数控制在 7~8 以内          | [pie.md](references/pie.md)                       |
| `radar`         | 多维指标评分对比，维度 ≤8              | [radar.md](references/radar.md)                   |
| `scatter`       | 两个数值维度的相关性                   | [scatter.md](references/scatter.md)               |
| `themeRiver`    | 多主题量级随时间演变                   | [theme-river.md](references/theme-river.md)       |

## 图表类型：统计 / 金融

| 组件 / API                  | 用途摘要              | 文件                                        |
| --------------------------- | --------------------- | ------------------------------------------- |
| `boxplot`                   | 多组样本分布对比      | [boxplot.md](references/boxplot.md)         |
| `candlestick`               | K 线                  | [candlestick.md](references/candlestick.md) |
| `histogram`                 | 频数分布              | [histogram.md](references/histogram.md)     |
| `parallel` / `parallelAxis` | 高维（>4 维）样本对比 | [parallel.md](references/parallel.md)       |

## option 组件：坐标系与布局

| 组件 / API                           | 用途摘要                                                                                                                | 文件                                      |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `calendar`                           | 日历热力（打卡、提交量）                                                                                                | [calendar.md](references/calendar.md)     |
| `geo`                                | 纯地理坐标系，可叠加 scatter/lines/heatmap                                                                              | [geo.md](references/geo.md)               |
| `grid`                               | 直角坐标系绘图区                                                                                                        | [grid.md](references/grid.md)             |
| `parallel` / `parallelAxis`          | 见"统计 / 金融"节                                                                                                       | [parallel-1.md](references/parallel-1.md) |
| `polar` / `radiusAxis` / `angleAxis` | 极坐标图（玫瑰图、周期曲线）                                                                                            | [polar.md](references/polar.md)           |
| `radar`                              | radar 系列的坐标系配置                                                                                                  | [radar-1.md](references/radar-1.md)       |
| `xAxis` / `yAxis`                    | 按数据形态选轴：类目 category（data 必填、折线用 boundaryGap: false）、连续 value（scale: true 关掉 0 基线）、时间 time | [x-axis.md](references/x-axis.md)         |

## 图表类型：关系 / 层级 / 地理

| 组件 / API        | 用途摘要                 | 文件                                    |
| ----------------- | ------------------------ | --------------------------------------- |
| `chord`           | 双向关系强度（部门互调） | [chord.md](references/chord.md)         |
| `graph`           | 关系网络                 | [graph.md](references/graph.md)         |
| `heatmap`         | 密度/热点分布            | [heatmap.md](references/heatmap.md)     |
| `lines`           | 航线/迁徙                | [lines.md](references/lines.md)         |
| `map`             | 行政区划着色             | [map.md](references/map.md)             |
| `sankey`          | 流向与流量分配           | [sankey.md](references/sankey.md)       |
| `scatter` / `geo` | 地图打点                 | [scatter-1.md](references/scatter-1.md) |
| `sunburst`        | 两到三层的占比结构       | [sunburst.md](references/sunburst.md)   |
| `tree`            | 层级结构（组织、目录）   | [tree.md](references/tree.md)           |
| `treemap`         | 层级 + 占比（空间占用）  | [treemap.md](references/treemap.md)     |

## 图表类型：扩展包

| 组件 / API                                                                                                                       | 用途摘要                   | 文件                                                              |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------- |
| `echarts-extension-bmap` / `echarts-extension-amap`                                                                              | 需要真实底图（路网、卫星） | [echarts-extension-bmap.md](references/echarts-extension-bmap.md) |
| `echarts-gl` / `bar3D` / `line3D` / `scatter3D` / `surface` / `map3D` / `globe` / `graphGL` / `flowGL` / `linesGL` / `scatterGL` | 三维与大规模渲染           | [echarts-gl.md](references/echarts-gl.md)                         |
| `echarts-liquidfill` / `liquidFill`                                                                                              | 单值占比水波球             | [echarts-liquidfill.md](references/echarts-liquidfill.md)         |
| `echarts-wordcloud` / `wordCloud`                                                                                                | 词频展示                   | [echarts-wordcloud.md](references/echarts-wordcloud.md)           |
