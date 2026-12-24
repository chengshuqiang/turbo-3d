---
skill: echarts
title: resize({ width, height })
category: 实例 API
names: [resize({ width, height })]
summary: 容器尺寸变化后重算画布与布局，不传参时自动读取容器当前尺寸。
---

# `resize({ width, height })`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`resize()` 让实例按容器的新尺寸重算画布、坐标系与所有元素位置。ECharts 不会自动感知容器变化，所有「侧栏折叠后图表变形」「Tab 切回来图被压扁」的问题，本质都是漏了 `resize()`。它也是导出图片、打印、全屏切换前的必要动作。

## 何时使用 / 何时不用

- 用：容器尺寸变化（`ResizeObserver` 回调中）。
- 用：Tab/路由切回、弹窗打开后图表从隐藏变可见。
- 用：全屏切换、分屏调整、浏览器窗口缩放（但应监听容器而非 `window`）。
- 用：导出图片或打印前确保画布尺寸正确。
- 不用：数据变化时不需要 `resize`，用 `setOption`。
- 不用：容器尺寸没变却频繁调用，会造成无谓重绘（大数据量下图明显卡）。

## 关键配置 / API

| 方法                                 | 说明与取值             | 默认值或注意事项                          |
| ------------------------------------ | ---------------------- | ----------------------------------------- |
| `chart.resize()`                     | 读取容器当前尺寸并重算 | 最常用形式                                |
| `chart.resize({ width, height })`    | 显式指定尺寸（px）     | 会脱离容器尺寸，后续容器变化仍需再调用    |
| `chart.resize({ silent: true })`     | 不触发 `resize` 事件   | 避免业务监听器被重复触发                  |
| `chart.resize({ animation: {...} })` | 控制 resize 过渡动画   | 以安装版本为准，大数据建议关闭            |
| `ResizeObserver`                     | 监听容器尺寸变化       | 替代 `window.resize`，能覆盖侧栏/Tab 场景 |
| rAF 合并                             | 多次触发合并成一帧执行 | 防抖动，避免连续 resize                   |

## 使用规范

1. `resize` 与组件注册无关；但要保证图表本身已正确注册，否则 resize 后仍是空白。
2. 容器必须有确定高度；容器 `height: auto` 或已隐藏时 `resize()` 读到 0，会把画布压成 0 尺寸。
3. 实例存 `shallowRef`/`useRef`，卸载前先 `observer.disconnect()` 再 `dispose()`，避免回调访问已销毁实例。
4. 用 `ResizeObserver` + `requestAnimationFrame` 合并：容器连续变化时只在下一帧调用一次 `resize()`。
5. 坑：只监听 `window.resize` 会漏掉侧栏折叠、Tab 切换、容器 `display` 变化，图表因此变形。
6. 坑：容器隐藏（`display: none`）时 `resize()` 无效，必须等容器可见后再调用，否则画布尺寸为 0 且不会自愈。
7. 坑：`resize()` 不会重置 option，但会重算 `dataZoom` 的百分比窗口；固定像素窗口在 resize 后语义会变。
8. 坑：在大数据图表上把 `resize()` 直接挂在 `mousemove`/滚动回调里，会造成明显掉帧，必须节流/合并。
9. 坑：`resize({ width, height })` 之后容器再变化不会自动跟随，非必要不要写死尺寸。

## 反例

```ts
// 错误：只监听 window，侧栏折叠后图表变形
window.addEventListener('resize', () => chart.resize())
```

```ts
// 错误：容器隐藏时 resize，画布变成 0 尺寸
document.getElementById('wrap')!.style.display = 'none'
chart.resize()
```

## 示例

```ts
import * as echarts from 'echarts/core'

const dom = document.getElementById('chart') as HTMLDivElement
const chart = echarts.init(dom)

// 用 ResizeObserver + rAF 合并，覆盖侧栏折叠、Tab 切换等场景
let frame = 0
const observer = new ResizeObserver(() => {
  if (frame) return // 同一帧内只执行一次
  frame = requestAnimationFrame(() => {
    frame = 0
    if (!dom.clientHeight) return // 容器隐藏时跳过，等可见后再 resize
    chart.resize({ silent: true }) // 不触发 resize 事件，避免联动重入
  })
})
observer.observe(dom)

// 从隐藏状态切回可见后，主动补一次
function onTabVisible() {
  chart.resize()
}

// 卸载顺序：断开监听 → 取消未执行的帧 → 销毁实例
function destroy() {
  observer.disconnect()
  if (frame) cancelAnimationFrame(frame)
  chart.dispose()
}
```
