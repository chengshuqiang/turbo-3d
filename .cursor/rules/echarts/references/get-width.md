---
skill: echarts
title: getWidth
category: 实例 API
names: [getWidth, getHeight, getDom]
summary: 读取实例当前宽高与容器 DOM，用于外部布局计算或绑定原生事件。
---

# `getWidth` / `getHeight` / `getDom`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`getWidth()` / `getHeight()` 返回实例当前的画布尺寸（像素），`getDom()` 返回实例挂载的容器元素。前者适合「需要在图表内部做像素级布局计算」的场合（如根据宽度决定标签是否显示），后者用于绑定原生事件、读取容器尺寸、或在外部做浮层定位。

## 何时使用 / 何时不用

- 用：需要根据实例宽度动态决定 `axisLabel.interval`、`label.show`、图例位置。
- 用：需要在容器上绑定原生事件（`mousedown`/`wheel`），或计算相对容器的鼠标坐标。
- 用：需要在导出、截图、浮层定位时获取画布的实时尺寸。
- 不用：需要容器实时尺寸，直接读 `getDom().clientWidth`（`getWidth` 是上一次 `resize` 后的值）。
- 不用：想通过 `getDom()` 改样式来「调图表」，应改 option。
- 不用：只想知道窗口尺寸，用 `window.innerWidth`。

## 关键配置 / API

| 方法                | 说明与取值                       | 默认值或注意事项                       |
| ------------------- | -------------------------------- | -------------------------------------- |
| `chart.getWidth()`  | 当前画布宽度（px）               | 只在 `resize` 后更新，不是容器的实时值 |
| `chart.getHeight()` | 当前画布高度（px）               | 容器隐藏时可能是 0 或旧值              |
| `chart.getDom()`    | 返回实例挂载的 DOM 容器          | 可绑定原生事件、读 `clientWidth`       |
| 与 `resize` 的关系  | 尺寸由 `resize()` 或初始化时确定 | 不调用 `resize` 时读到的值会过期       |
| 隐藏容器场景        | 返回旧尺寸或 0                   | 展示前必须重新 `resize`                |

## 使用规范

1. 与组件注册无关；但需要 `getWidth` 做布局判断的配置（如 `axisLabel.interval`）在使用前确认已注册 `GridComponent` 等坐标系组件。
2. 容器高度确定；容器隐藏时 `getHeight()` 不可信，展示前先 `resize()` 再读取。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`dispose` 后再调用这些方法会抛错。
4. `ResizeObserver` 触发 `resize()` 后再读尺寸；把「读尺寸 + 改 option」放在同一回调里时，注意不要形成 `setOption → resize → setOption` 循环。
5. 坑：把 `getWidth()` 当作容器实时宽度缓存起来会读到过期值（侧栏刚折叠、Tab 刚切过来时尤其明显）。
6. 坑：用 `getDom()` 手工改 `style.width/height` 而不调用 `resize()`，画布不会跟着变，出现「容器变了图没变」的假象。
7. 坑：容器有 CSS `transform: scale()` 时，`getWidth()` 给出的是布局尺寸而非缩放后的视觉尺寸，浮层定位会偏。
8. 坑：`getDom()` 返回的容器由 ECharts 管理内部子节点，不要在它内部插入自己的 DOM，会被重绘覆盖。

## 反例

```ts
// 错误：缓存宽度，侧栏折叠后仍是旧值
const w = chart.getWidth() // 之后一直用 w 判断标签密度
```

```ts
// 错误：直接改容器样式却不 resize，画布尺寸没变
chart.getDom().style.width = '400px'
```

## 示例

```ts
import * as echarts from 'echarts/core'

const chart = echarts.init(document.getElementById('chart')!)

// 根据实例宽度决定标签密度（读之前先确保尺寸是最新的）
function applyDensity() {
  const width = chart.getWidth()
  chart.setOption({
    xAxis: {
      axisLabel: {
        interval: width < 480 ? 'auto' : 0, // 窄屏抽样显示
        rotate: width < 480 ? 30 : 0,
      },
    },
  })
}

// 在容器上绑定原生事件：坐标需相对容器计算
const dom = chart.getDom()
dom.addEventListener('dblclick', (e) => {
  const rect = dom.getBoundingClientRect()
  console.log('相对容器坐标', e.clientX - rect.left, e.clientY - rect.top)
  console.log('当前画布尺寸', chart.getWidth(), chart.getHeight())
})

// 尺寸监听：resize 之后再读尺寸才是最新值
const observer = new ResizeObserver(() => {
  chart.resize()
  applyDensity()
})
observer.observe(dom)
```
