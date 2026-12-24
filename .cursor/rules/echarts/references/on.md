---
skill: echarts
title: on
category: 实例 API
names: [on, off]
summary: 绑定与解绑图表交互事件，从回调参数里取数据项、系列与坐标做业务联动。
---

# `on` / `off`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`chart.on(eventName, handler)` 监听图表交互事件（`click`、`legendselectchanged`、`datazoom`、`brushSelected`、`finished` 等），回调参数里带着命中的数据项、系列索引与坐标，是「点图表跳详情」的实现基础。`off(eventName, handler)` 用于解绑，必须传入同一个函数引用才有效。

## 何时使用 / 何时不用

- 用：点击柱子/扇区跳转详情页或打开抽屉。
- 用：监听 `legendselectchanged` 同步外部筛选器状态。
- 用：监听 `datazoom` / `brushSelected` 触发数据请求或统计。
- 用：监听 `finished` 判断渲染完成（用于导出图片或隐藏 loading）。
- 不用：需要主动驱动图表，用 `dispatchAction`。
- 不用：需要在 canvas 上做复杂手势，用 `getDom()` 绑原生事件更灵活。
- 不用：只为改样式，直接改 option。

## 关键配置 / API

| 方法                                       | 说明与取值                                              | 默认值或注意事项                   |
| ------------------------------------------ | ------------------------------------------------------- | ---------------------------------- |
| `chart.on('click', handler)`               | 点击图形元素                                            | 只有命中图形/数据项才触发          |
| `chart.on('legendselectchanged', handler)` | 图例开关变化                                            | 参数含 `selected` 全量状态         |
| `chart.on('datazoom', handler)`            | 缩放窗口变化                                            | 高频触发，回调里要节流             |
| `chart.on('brushSelected', handler)`       | 框选变化                                                | 参数含 `batch[].selected[]`        |
| `chart.on('finished', handler)`            | 渲染/动画结束                                           | 用于导出与后置逻辑                 |
| `chart.off(eventName, handler)`            | 解绑指定 handler                                        | 必须传同一引用，匿名函数无法解绑   |
| `chart.off(eventName)`                     | 解绑该事件的所有 handler                                | 会误伤其他模块的监听，慎用         |
| `params` 结构                              | `seriesIndex`/`dataIndex`/`name`/`value`/`data`/`event` | `params.data` 是你传入的原始数据项 |

## 使用规范

1. 事件本身不需要注册组件，但事件只在渲染出图形后才触发；漏注册图表/组件时「点了没反应」要先查注册。
2. 容器高度确定；`click` 依赖真实像素命中，容器隐藏时不会有事件。
3. 实例存 `shallowRef`/`useRef`，卸载时先 `off` 再 `dispose()`；`dispose()` 会解绑内部事件，但业务闭包引用需自行释放。
4. 事件必须在初始化后注册一次，不要放在每次 `setOption` 之后；`ResizeObserver` 只负责 `resize()`，不涉及事件绑定。
5. 坑：每次 `setOption` 后都 `on` 一次，会导致一次点击触发多次回调（最常见的重复请求来源）。
6. 坑：用匿名函数 `chart.on('click', (p) => {...})` 注册后无法 `off`，组件反复挂载会累积监听。
7. 坑：`click` 只有在点到图形元素时触发，点空白区域不会触发；需要「点任意位置」时用 `getDom()` 绑原生事件 + `containPixel` 判断。
8. 坑：`datazoom`、`brushSelected` 在拖动过程中高频触发，回调里直接发请求会打爆接口，必须节流（`debounce`）。
9. 坑：`finished` 在每次动画结束都会触发（包括数据更新），不能用它当作「只执行一次」的信号。

## 反例

```ts
// 错误：每次更新数据都重新绑定，一次点击触发 N 次回调
function update(data) {
  chart.setOption({ series: [{ data }] })
  chart.on('click', handleClick)
}
```

```ts
// 错误：匿名函数无法 off，组件反复挂载后监听累积
chart.on('click', (p) => openDetail(p.data))
```

## 示例

```ts
import * as echarts from 'echarts/core'

const chart = echarts.init(document.getElementById('chart')!)

// 命名 handler：可解绑、可复用
function handleClick(params: echarts.ECElementEvent) {
  const { seriesIndex, dataIndex, name, data } = params
  console.log('命中数据项', seriesIndex, dataIndex, name, data)
  // openDetail(data) 之类的业务动作
}

function handleLegendChange(params: any) {
  console.log('当前图例状态', params.selected)
}

// 只绑定一次，放在初始化流程里（而不是每次 setOption 之后）
chart.on('click', handleClick)
chart.on('legendselectchanged', handleLegendChange)

// 高频事件必须节流
let zoomTimer: ReturnType<typeof setTimeout> | undefined
chart.on('datazoom', () => {
  clearTimeout(zoomTimer)
  zoomTimer = setTimeout(() => console.log('窗口已稳定'), 200)
})

// 卸载：先 off 再 dispose
function destroy() {
  chart.off('click', handleClick)
  chart.off('legendselectchanged', handleLegendChange)
  chart.dispose()
}
```
