---
skill: echarts
title: toolbox
category: option 组件：数据与交互
names: [toolbox]
summary: 提供导出图片、视图还原、数据视图、区域缩放等内置工具按钮，按需开启。
---

# `toolbox`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

`toolbox` 在图表右上角生成一排内置工具按钮：`saveAsImage`（导出图片）、`restore`（还原初始配置）、`dataView`（查看/编辑数据）、`dataZoom`（区域缩放）、`magicType`（折线/柱状互换）、`brush`（框选）。它是「零成本获得常用交互」的手段，但每个功能都带来配置成本与数据暴露风险，必须按需开启。

## 何时使用 / 何时不用

- 用：内部报表需要「导出图片」或「看原始数据」的自助能力。
- 用：探索型分析需要 `restore` + `dataZoom` + `magicType` 快速切换视角。
- 用：需要让用户截图分享图表结论（`saveAsImage.pixelRatio` 提高清晰度）。
- 不用：面向外部的产品页面，`dataView` 会暴露全量数据，风险大于收益。
- 不用：移动端小屏，按钮遮挡图表且难以点中，改用页面级操作。
- 不用：已有自定义操作栏（DOM），重复的工具入口会造成认知负担。

## 关键配置 / API

| 配置项 / 方法          | 说明与取值                                             | 默认值或注意事项                         |
| ---------------------- | ------------------------------------------------------ | ---------------------------------------- |
| `feature.saveAsImage`  | 导出图片，`type`/`name`/`pixelRatio`/`backgroundColor` | `pixelRatio` 默认 1；设为 2~3 提清晰度   |
| `feature.restore`      | 还原到 `setOption` 时的初始状态                        | 与后续 `setOption` 的关系以版本为准      |
| `feature.dataView`     | 数据视图，`readOnly`/`optionToContent`                 | `readOnly: true` 才可防止用户改数        |
| `feature.dataZoom`     | 区域缩放（框选缩放）                                   | 与 `dataZoom` 组件语义不同，是框选后缩放 |
| `feature.magicType`    | 折线/柱状/堆叠切换，`type: ['line','bar']`             | 需要两类图表都已注册                     |
| `feature.brush`        | 框选工具入口                                           | 需注册 `BrushComponent`                  |
| `right`/`top`/`orient` | 工具条位置与排列方向                                   | 默认右上角，易与 `legend` 冲突           |
| `iconStyle`            | 图标颜色与边框                                         | 深色主题需显式设置                       |
| `showTitle`            | 是否显示悬停提示文案                                   | 默认 `true`                              |

## 使用规范

1. 按需注册 `ToolboxComponent`；用 `feature.brush` 还要 `BrushComponent`、用 `feature.dataZoom` 还要 `DataZoomComponent`，缺一个对应按钮就失效。
2. 容器高度确定；工具条默认贴右上角，与 `legend`、`title` 位置冲突时需调整 `right`/`top` 或图例位置。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；导出的图片来自 canvas，实例销毁后无法再导出。
4. `ResizeObserver` 触发 `resize()`；小屏下应隐藏 `toolbox`（`show: false`）而不是挤压图表。
5. 坑：`dataView` 默认展示并可编辑原始数据，含手机号、金额等敏感字段时必须关闭或设 `readOnly: true`。
6. 坑：隐藏容器（`display: none` 或尺寸为 0）中点击导出会得到空白图片，导出前须确保容器可见并 `resize()`。
7. 坑：`feature.magicType` 需要折线与柱状两种图表都注册，否则切换后图面空白。
8. 坑：`magicType` 切换的是当前系列类型，多系列混杂时结果可能不符合预期，复杂图表建议关掉该项。
9. 导出图片默认无背景（透明）且不含 DOM 标题，需显式设 `backgroundColor: '#fff'` 并在 canvas 内提供标题。

## 反例

```ts
// 错误：对外页面开了 dataView，用户可直接看到全量明细数据
feature: {
  dataView: {
    show: true
  }
}
```

```ts
// 错误：容器隐藏时导出，得到空白图片
document.getElementById('chart')!.style.display = 'none'
chart.getDataURL()
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import {
  GridComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  CanvasRenderer,
])

const option: echarts.EChartsCoreOption = {
  title: { text: '月度销量', left: 12, top: 8 },
  tooltip: { trigger: 'axis' },
  grid: { left: 56, right: 24, top: 64, bottom: 40 },
  xAxis: { type: 'category', data: ['1月', '2月', '3月', '4月'] },
  yAxis: { type: 'value' },
  toolbox: {
    right: 12,
    top: 8,
    showTitle: true,
    iconStyle: { borderColor: '#8892a6' },
    feature: {
      saveAsImage: { type: 'png', name: 'monthly-sales', pixelRatio: 2, backgroundColor: '#fff' },
      restore: {},
      // dataView 关闭：避免暴露明细数据
      magicType: { type: ['line', 'bar'], title: { line: '折线', bar: '柱状' } },
    },
  },
  series: [{ name: '销量', type: 'bar', barMaxWidth: 28, data: [124, 98, 152, 136] }],
}
```
