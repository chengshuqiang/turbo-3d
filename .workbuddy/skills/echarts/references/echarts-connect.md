---
skill: echarts
title: echarts.connect
category: 实例 API
names: [echarts.connect, disconnect]
summary: 把同组实例的 tooltip、图例、缩放与框选联动起来，实现多图同屏同步。
---

# `echarts.connect` / `disconnect`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`echarts.connect(group)` 让同一组内的多个独立实例联动：鼠标在某图移动时，其他图的 tooltip/axisPointer 同步跟随，图例开关、`dataZoom` 缩放、`brush` 框选也会一起变化。它是「一屏多图共享同一时间轴」的标准做法，比手工监听事件再 `dispatchAction` 更稳。

## 何时使用 / 何时不用

- 用：多个图表共享同一时间轴/类目（折线 + 柱状 + 面积），需要同步读数。
- 用：需要一处缩放、多图跟随（如三个指标同屏看同一时间段）。
- 用：需要图例开关在多图之间保持一致。
- 不用：图表之间维度或类目完全不同（联动会出现「同步到空数据点」）。
- 不用：同一个实例内的多 grid 联动，用 `axisPointer.link` 即可，不必 `connect`。
- 不用：只需要单向驱动（表格 → 图表），用 `dispatchAction` 更可控。

## 关键配置 / API

| 方法                       | 说明与取值                                    | 默认值或注意事项                   |
| -------------------------- | --------------------------------------------- | ---------------------------------- |
| `chart.group = 'g1'`       | 给实例打组名                                  | 必须在 `connect` 之前设置          |
| `echarts.connect('g1')`    | 连接该组的所有实例                            | 也可传实例或实例数组（以版本为准） |
| `echarts.disconnect('g1')` | 断开联动                                      | 卸载/切页时调用，避免残留          |
| `chart.group = ''`         | 退出分组                                      | 单个实例退组时使用                 |
| 联动范围                   | tooltip、axisPointer、legend、dataZoom、brush | 只对已注册对应组件的实例生效       |
| 触发事件                   | `updateAxisPointer` 等内部事件                | 一般不需要手工监听                 |

## 使用规范

1. 联动依赖各组件的注册：`TooltipComponent`/`AxisPointerComponent`/`LegendComponent`/`DataZoomComponent`/`BrushComponent` 谁缺失，谁的联动行为就缺失。
2. 容器高度确定；联动以像素坐标同步，容器尺寸为 0 时联动位置会错乱。
3. 实例存 `shallowRef`/`useRef`，卸载时先 `echarts.disconnect(group)` 再逐个 `dispose()`。
4. 每个实例都要自己 `ResizeObserver` + `resize()`；`connect` 不会替你做尺寸同步。
5. 坑：忘记 `disconnect` 时，组内会残留已销毁实例的引用，表现为「某些图不再联动」或内存不释放。
6. 坑：组名要按页面/模块隔离（如 `detail-${id}`），全局共用一个组名会把不相关的图表串在一起。
7. 坑：各组的数据类目不一致时，tooltip 会同步到对方不存在的点上，显示空值或错位，联动前应保证 x 轴类目一致。
8. 坑：`connect` 之后如果某图 `setOption(notMerge)` 重建了系列，联动通常仍可用，但图例/缩放状态会被重置。

## 反例

```ts
// 错误：没有设置 group 就调用 connect，组内没有成员，联动无效
echarts.connect('g1')
chartA.setOption(optionA)
```

```ts
// 错误：全局共用一个组名，不相关页面的图表也被联动
chartA.group = 'all'
chartB.group = 'all'
```

## 示例

```ts
import * as echarts from 'echarts/core'

const group = `dashboard-${Date.now()}` // 按页面/模块隔离组名

const chartA = echarts.init(document.getElementById('a')!)
const chartB = echarts.init(document.getElementById('b')!)

chartA.group = group // 必须在 connect 之前设置
chartB.group = group
echarts.connect(group) // tooltip / legend / dataZoom / brush 联动

// 卸载：先断开联动，再逐个销毁
function destroy() {
  echarts.disconnect(group)
  chartA.dispose()
  chartB.dispose()
}

// 两图共用同一份类目，避免联动时读到空数据点
const xAxisData = ['6-01', '6-02', '6-03', '6-04']
```
