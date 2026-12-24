---
skill: echarts
title: echarts-wordcloud
category: 图表类型：扩展包
names: [echarts-wordcloud, wordCloud]
summary: 按词频大小排布词云，用字号编码权重，适合快速感知高频关键词。
---

# `echarts-wordcloud` / `wordCloud`

> ECharts（echarts）· 分类：图表类型：扩展包
> 返回目录：[index.md](../index.md)

## 用途

词云：把一组词按权重排布在一个区域内，字号编码词频，颜色与旋转增加视觉层次。它的价值是「快速感知哪些词最突出」，不是精确比较；读者只能看出量级档位，因此常作为舆情、搜索词、标签体系的概览图。

## 何时使用 / 何时不用

- 用：几十到上百个关键词的权重概览（评论高频词、搜索词）。
- 用：作为详情页/报表的辅助视觉，不强求精确读数。
- 用：需要点击词条跳转到筛选结果的交互入口。
- 不用：需要精确比较词频排名，用横向 `bar`（词云的字号感知误差很大）。
- 不用：词数超过 300 或长句较多，排版会挤成噪点。
- 不用：需要展示时间趋势或关系，词云没有这两个维度。

## 关键配置 / API

| 配置项 / 方法                    | 说明与取值                                                  | 默认值或注意事项                                  |
| -------------------------------- | ----------------------------------------------------------- | ------------------------------------------------- |
| `type`                           | 固定 `'wordCloud'`                                          | 需安装扩展并注册，否则类型无法识别                |
| `data`                           | `[{ name, value }]` 或 `[{ name, value, textStyle }]`       | `value` 决定字号，缺失时字号无差异                |
| `sizeRange`                      | 字号范围 `[min, max]`，像素                                 | 默认 `[12, 60]`；容器小时需同步缩小               |
| `rotationRange` / `rotationStep` | 旋转角度范围与步长（度）                                    | 默认 `[-90, 90]`/`45`；中文竖排可读性差，建议限制 |
| `gridSize`                       | 词间碰撞检测的网格粒度                                      | 默认 `8`；越小排布越密但计算越慢                  |
| `shape`                          | `'circle'`/`'cardioid'`/`'diamond'`/`'triangle-forward'` 等 | 决定整体轮廓                                      |
| `width` / `height`               | 词云画布尺寸，默认取容器                                    | 显式设置可与容器解耦，但要与 `sizeRange` 匹配     |
| `layoutAnimation`                | 是否逐词入场动画                                            | 词多时设为 `false` 可显著提速                     |
| `drawOutOfBound`                 | 是否允许超界绘制                                            | 默认 `false`；开启后可能溢出容器                  |

## 使用规范

1. 扩展需单独安装并在 `init` 之前注册；漏注册时 `type: 'wordCloud'` 不渲染且无提示。
2. 容器高度确定；词云排布依赖容器尺寸，`init` 时尺寸为 0 会导致所有词堆在原点。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；词云每次 `setOption` 都会重新排布，代价较高。
4. `ResizeObserver` 触发 `resize()` 时要理解：resize 会重新计算排布，视觉上会整体「重排一次」，交互频繁时建议加防抖。
5. 坑：权重差异过大（最大/最小 >100）时，小词会缩到不可读，建议先做对数压缩或截断 Top N。
6. 坑：`layoutAnimation: true` 在词数上百时首屏明显卡顿，长列表/大屏场景应设为 `false`。
7. 坑：点击跳转需要自己 `chart.on('click', handler)` 并读 `params.name`，扩展不会自动绑定行为。
8. 坑：`rotationRange` 允许大角度时中文可读性骤降，中文词云建议限制在 `0` 或 `[-30, 30]`。

## 反例

```ts
// 错误：value 全为 1，所有词同字号，失去了词云的意义
series: [{ type: 'wordCloud', data: words.map((w) => ({ name: w, value: 1 })) }]
```

```ts
// 错误：词数 500 且开入场动画，首屏卡死
series: [{ type: 'wordCloud', layoutAnimation: true, data: fiveHundredWords }]
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import 'echarts-wordcloud' // 需额外安装并注册

echarts.use([TooltipComponent, CanvasRenderer])

const chart = echarts.init(document.getElementById('chart')!, undefined, { renderer: 'canvas' })
// 点击词条时自行处理跳转/筛选
chart.on('click', (params) => {
  console.log('选中词', params.name) // 扩展不会自动绑定行为
})

const option: echarts.EChartsCoreOption = {
  tooltip: { show: true },
  series: [
    {
      type: 'wordCloud',
      shape: 'circle',
      sizeRange: [12, 52], // 与容器尺寸匹配
      rotationRange: [0, 0], // 中文不做旋转，保证可读
      gridSize: 8,
      layoutAnimation: false, // 词多时关闭入场动画
      width: '96%',
      height: '96%',
      textStyle: {
        fontFamily: 'sans-serif',
        color: () => `hsl(${Math.random() * 40 + 200}, 70%, 45%)`,
      },
      emphasis: { textStyle: { fontWeight: 'bold' } },
      data: [
        { name: '性能', value: 120 },
        { name: '文档', value: 96 },
        { name: '兼容', value: 74 },
        { name: '体积', value: 58 },
        { name: '动画', value: 40 },
      ],
    },
  ],
}

chart.setOption(option)
```
