---
skill: echarts
title: polar
category: option 组件：坐标系与布局
names: [polar, radiusAxis, angleAxis]
summary: 声明极坐标系，为玫瑰图与周期曲线提供角度轴与半径轴。
---

# `polar` / `radiusAxis` / `angleAxis`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

极坐标系的三个顶层键：`polar` 定义圆心与半径，`angleAxis` 定义角度方向的一圈刻度（像「圆形横轴」），`radiusAxis` 定义由内到外的半径刻度。系列通过 `coordinateSystem: 'polar'` 使用它，典型图形是南丁格尔玫瑰图与周期性曲线（风向、24 小时节律）。

## 何时使用 / 何时不用

- 用：周期性数据（一天 24 小时、一年 12 个月的用电/流量），极坐标能弱化首尾断裂感。
- 用：玫瑰图表达类目占比/量级，同时避免饼图「角度难辨」的问题（半径编码数值）。
- 用：需要环形布局的 `bar`/`scatter`/`line`（如仪表盘式环形柱）。
- 不用：普通类目对比，直角坐标 `bar` 更易读。
- 不用：部分与整体的构成（角度语义），用 `pie`。
- 不用：角度轴类目超过 12 个，标签与扇形会重叠到无法阅读。

## 关键配置 / API

| 配置项 / 方法             | 说明与取值                                | 默认值或注意事项                      |
| ------------------------- | ----------------------------------------- | ------------------------------------- |
| `polar.center` / `radius` | 圆心与半径，可为百分比或像素              | 默认居中；半径默认按容器较小边计算    |
| `angleAxis.type`          | `'category'`（玫瑰图）/`'value'`/`'time'` | 玫瑰图必须 `category` 且提供 `data`   |
| `angleAxis.startAngle`    | 起始角度（度），`90` 为正上方             | 默认 `90`；调整可让首类目落在期望方位 |
| `angleAxis.clockwise`     | 是否顺时针排布                            | 默认 `true`                           |
| `radiusAxis.type`         | 通常 `'value'`                            | 玫瑰图的半径即数值通道                |
| `radiusAxis.min`/`max`    | 半径轴量程                                | 固定量程可让多个图之间可比            |
| `splitLine` / `splitArea` | 极坐标网格与分区底色                      | `splitArea.show` 可做雷达式的环带背景 |
| 系列 `polarIndex`         | 绑定第几个 `polar`                        | 多极坐标并存时必填                    |

## 使用规范

1. 按需注册 `PolarComponent`（同时提供 `polar`、`angleAxis`、`radiusAxis`），并注册对应图表（`BarChart`/`LineChart`/`ScatterChart`）；漏注册时极坐标系列无处可画。
2. 容器高度确定且接近正方形；极坐标按最小边计算半径，宽扁容器会把圆压小并偏上。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`polar` 变更属于布局变更，merge 生效即可。
4. `ResizeObserver` 触发 `resize()`；半径用百分比时随容器变化，`angleAxis` 标签可能溢出画布。
5. 坑：系列写了 `coordinateSystem: 'polar'` 但 option 顶层没有 `polar` 块，图面完全空白且不报错。
6. 坑：玫瑰图必须把类目放 `angleAxis`、数值放 `radiusAxis`；两者写反时图形会变成满圈的怪异形状。
7. 坑：`angleAxis` 类目超过 12 个时标签互相压叠，应减少类目或改用 `bar`。
8. 坑：多个极坐标图并列时要写 `polarIndex`，否则所有系列都画在第一个 `polar` 上。

## 反例

```ts
// 错误：系列声明了 polar 坐标系，但顶层没有 polar/angleAxis/radiusAxis
series: [{ type: 'bar', coordinateSystem: 'polar', data: [1, 2, 3] }]
```

```ts
// 错误：玫瑰图把类目放在 radiusAxis，数值放 angleAxis，图形语义颠倒
angleAxis: { type: 'value' },
radiusAxis: { type: 'category', data: ['A', 'B', 'C'] }
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { PolarComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, LineChart, PolarComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item' },
  polar: { center: ['50%', '50%'], radius: ['12%', '72%'] }, // 内径留出中心空白
  angleAxis: {
    type: 'category',
    data: ['00', '04', '08', '12', '16', '20'], // 类目控制在 12 个以内
    startAngle: 90,
    clockwise: true,
    axisLabel: { fontSize: 11 },
  },
  radiusAxis: { type: 'value', name: '请求量', splitLine: { show: true } },
  series: [
    {
      type: 'bar', // 玫瑰图：类目在角度轴，数值在半径轴
      coordinateSystem: 'polar',
      roundCap: true,
      data: [820, 460, 1200, 1680, 1320, 940],
      itemStyle: { opacity: 0.85 },
    },
  ],
}
```
