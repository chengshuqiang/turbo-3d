---
skill: echarts
title: markPoint
category: option 组件：数据与交互
names: [markPoint, markLine, markArea]
summary: 在系列上标注极值点、阈值线与区间带，直接把结论画到数据上。
---

# `markPoint` / `markLine` / `markArea`

> ECharts（echarts）· 分类：option 组件：数据与交互
> 返回目录：[index.md](../index.md)

## 用途

三个标注组件挂在 `series` 内部：`markPoint` 标点（最大值、最小值、指定坐标），`markLine` 标线（阈值、均值、参考线），`markArea` 标区间（时间段、异常区间）。它们把「结论」直接画在数据上，读者不必自己找极值与阈值，是报表与监控大屏最常用的注解手段。

## 何时使用 / 何时不用

- 用：需要突出极值（最高销量、最低延迟），用 `markPoint` 的 `type: 'max'/'min'`。
- 用：需要表达业务阈值/SLA 线，用 `markLine` 的 `{ yAxis: 100 }`。
- 用：需要标出一个时间区间（大促、故障窗口），用 `markArea` 的双端点。
- 不用：标注数量超过 5 个，图面会被注解挤满，改用 tooltip 或表格。
- 不用：标注需要随筛选动态变化且逻辑复杂时，用独立 series（`line`/`scatter`）而非标注组件。
- 不用：无坐标系的图表（`pie`/`funnel`）不支持这些标注。

## 关键配置 / API

| 配置项 / 方法                     | 说明与取值                                           | 默认值或注意事项                         |
| --------------------------------- | ---------------------------------------------------- | ---------------------------------------- |
| `markPoint.data[].type`           | `'max'`/`'min'`/`'average'`                          | 自动取该系列对应极值点                   |
| `markPoint.data[].coord`          | `[x, y]` 指定坐标                                    | 类目轴写类目名与数值                     |
| `markPoint.symbol` / `symbolSize` | 标注符号与大小                                       | 默认气泡，密集时改小或改 `'pin'`         |
| `markLine.data[]`                 | `{ yAxis: 100 }`、`{ type: 'average' }` 或两端点数组 | 数组形式表示两点之间的线段               |
| `markLine.symbol`                 | 端点符号，常设 `'none'`                              | 默认箭头，报表线建议去掉                 |
| `markArea.data`                   | 二维数组 `[[起点, 终点]]`                            | 每一项必须是两个端点对象                 |
| `label.formatter`                 | 标注文字模板                                         | 阈值线建议写清业务含义（如「SLA 80ms」） |
| `silent`                          | 是否禁用标注的鼠标交互                               | 纯视觉标注建议 `true`，避免遮挡 tooltip  |
| `itemStyle` / `lineStyle`         | 标注的填充与线条样式                                 | 阈值线用醒目色，区间带用低透明度填充     |

## 使用规范

1. 按需注册 `MarkPointComponent`、`MarkLineComponent`、`MarkAreaComponent`——三者是独立模块，最易漏注册，漏了只是标注不显示，图表其它部分正常，很难第一时间发现。
2. 容器高度确定；标注会占用绘图区边缘空间，`grid.top` 需留出标注文字的余量。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；标注配置写在 `series` 内，随系列一起 merge 或 `notMerge`。
4. `ResizeObserver` 触发 `resize()`；标注位置随坐标重算，但文字可能溢出画布，需配合 `label.offset`。
5. 坑：`markArea.data` 必须是二维数组（每一段两个端点），写成扁平对象数组会渲染不出区间且无提示。
6. 坑：不要在已被 `visualMap` 过滤或 `dataZoom` 裁掉的区间上硬编码标注，读者会看到「标注指向空白区域」。
7. 坑：`markPoint` 的 `coord` 在类目轴上必须写类目值（字符串），写索引会标到错误的类目。
8. 坑：多个系列都写 `markLine` 会出现重复的阈值线，应只在主系列上写一次。

## 反例

```ts
// 错误：markArea.data 用了扁平对象，区间画不出来
markArea: {
  data: [{ xAxis: '6-01' }, { xAxis: '6-05' }]
}
```

```ts
// 错误：坐标写索引而不是类目名，标注落到了错误日期
markPoint: {
  data: [{ coord: [3, 120], name: '峰值' }]
}
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'axis' },
  grid: { left: 56, right: 24, top: 48, bottom: 48 },
  xAxis: { type: 'category', data: ['6-01', '6-02', '6-03', '6-04', '6-05', '6-06'] },
  yAxis: { type: 'value', name: 'ms', scale: true },
  series: [
    {
      name: 'P95',
      type: 'line',
      showSymbol: false,
      data: [120, 132, 98, 142, 90, 110],
      markPoint: {
        symbolSize: 42,
        silent: true, // 纯视觉标注不拦 tooltip
        data: [
          { type: 'max', name: '最高' }, // 自动取极值点
          { type: 'min', name: '最低' },
        ],
        label: { fontSize: 10 },
      },
      markLine: {
        symbol: 'none',
        lineStyle: { color: '#f56c6c', type: 'dashed' },
        label: { formatter: 'SLA 130ms', position: 'insideEndTop' },
        data: [{ yAxis: 130 }], // 阈值线
      },
      markArea: {
        silent: true,
        itemStyle: { color: 'rgba(245,108,108,.12)' },
        label: { show: true, position: 'top', formatter: '故障窗口' },
        data: [[{ xAxis: '6-04' }, { xAxis: '6-05' }]], // 二维数组：两个端点
      },
    },
  ],
}
```
