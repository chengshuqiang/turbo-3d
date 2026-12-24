---
skill: echarts
title: convertToPixel
category: 实例 API
names: [convertToPixel, convertFromPixel, containPixel]
summary: 在数据坐标与像素坐标之间双向换算，用于自定义标注、命中判断与浮层定位。
---

# `convertToPixel` / `convertFromPixel` / `containPixel`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

这三个方法负责坐标系换算：`convertToPixel` 把数据值算成容器内的像素坐标，`convertFromPixel` 把鼠标像素位置反算成数据值，`containPixel` 判断某个像素点是否落在坐标系/图形内。它们让「DOM 浮层对齐图表位置」「点击是否命中图表区域」「自定义标注」变成可实现的。

## 何时使用 / 何时不用

- 用：需要在图表上叠加 DOM 浮层（如自定义标签、气泡卡片）并跟随数据点定位。
- 用：需要在任意点击中区分「点在图内还是图外」，再决定是否处理。
- 用：需要做自定义命中判断（如点击某个网格区间）。
- 用：拖拽交互中要把鼠标像素反算成数据值。
- 不用：只是要读某点的值，用 tooltip 的 `params.data`。
- 不用：需要标注极值/阈值，直接用 `markPoint`/`markLine`。

## 关键配置 / API

| 方法                              | 说明与取值                                                                 | 默认值或注意事项                             |
| --------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| `convertToPixel(finder, value)`   | 数据值 → 像素坐标                                                          | `finder` 指定坐标系，如 `{ seriesIndex: 0 }` |
| `convertFromPixel(finder, pixel)` | 像素坐标 → 数据值                                                          | 返回值结构与轴类型相关（类目轴返回类目名）   |
| `containPixel(finder, pixel)`     | 像素点是否在坐标系内                                                       | 返回布尔值，适合做点击命中前置判断           |
| `finder`                          | `{ seriesIndex }`/`{ xAxisIndex }`/`{ geoIndex }`/`{ gridIndex }`/`'grid'` | 极坐标、地理坐标必须用对应的 `finder`        |
| 返回值形态                        | 单个值返回 `[x, y]` 数组，数组输入返回数组的数组                           | 批量换算时注意解构层级                       |
| 依赖时机                          | 必须在 `setOption` 且布局完成后调用                                        | 立即调用可能拿到旧值或 `NaN`                 |

## 使用规范

1. 仅需已注册的坐标系组件（`GridComponent`/`GeoComponent`/`PolarComponent`），与具体图表类型无关；坐标系未注册时换算结果不可用。
2. 容器高度确定；`convertToPixel` 返回的是相对容器的像素，容器尺寸为 0 或隐藏时结果无意义。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`dispose` 后调用这些方法会抛错。
4. `resize()` 之后必须重新换算，缓存的像素坐标全部失效（这是最常见的浮层错位原因）。
5. 坑：`setOption` 后立即调用可能拿到旧布局（渲染是异步的），需要 `requestAnimationFrame` 或在 `finished` 事件后再换算。
6. 坑：极坐标与地理坐标必须用对应 `finder`（`{ geoIndex }`/`{ polarIndex }`），用 `{ seriesIndex }` 在部分场景下会得到错误结果。
7. 坑：`convertFromPixel` 在类目轴上返回的是类目名而不是索引，直接当索引使用会取错数据。
8. 坑：容器有 transform/缩放（如大屏整体 `scale`）时，鼠标事件的 `offsetX` 与换算结果不同源，需要统一坐标系。

## 反例

```ts
// 错误：setOption 后立刻换算，布局还没完成，得到旧值
chart.setOption(option)
const pos = chart.convertToPixel({ seriesIndex: 0 }, [3, 120])
```

```ts
// 错误：把 convertFromPixel 的结果当索引使用（类目轴返回的是类目名）
const idx = chart.convertFromPixel({ xAxisIndex: 0 }, [x, 0])
const value = data[idx] // idx 实际是 '6-03' 这类字符串
```

## 示例

```ts
import * as echarts from 'echarts/core'

const chart = echarts.init(document.getElementById('chart')!)
chart.setOption(option)

// 等布局完成后再换算（渲染是异步的）
requestAnimationFrame(() => {
  // 数据坐标 → 像素坐标
  const point = chart.convertToPixel({ seriesIndex: 0 }, ['6-03', 120]) as number[]

  // 把 DOM 浮层定位到该数据点上方
  const tip = document.getElementById('tip')!
  tip.style.left = `${point[0]}px`
  tip.style.top = `${point[1] - 36}px`
})

// 点击命中判断：先确认点在坐标系内，再做业务处理
chart.getDom().addEventListener('click', (e) => {
  const rect = (e.target as HTMLElement).getBoundingClientRect()
  const pixel: [number, number] = [e.clientX - rect.left, e.clientY - rect.top]
  if (!chart.containPixel({ gridIndex: 0 }, pixel)) return // 点在图外直接返回
  const data = chart.convertFromPixel({ seriesIndex: 0 }, pixel) // 反算数据值
  console.log('反算坐标', data)
})
```
