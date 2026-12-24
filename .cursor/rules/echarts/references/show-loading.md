---
skill: echarts
title: showLoading
category: 实例 API
names: [showLoading, hideLoading]
summary: 数据未就绪时显示加载遮罩，请求结束后必须隐藏，避免永久空白或常驻遮罩。
---

# `showLoading` / `hideLoading`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`showLoading(type?, opts?)` 在画布上覆盖一层加载动画与提示文字，`hideLoading()` 移除它。它解决「首屏请求未返回时容器一片空白、用户以为坏了」的问题，是图表级 loading 的最轻量实现；比在容器上盖 DOM 更省事，也不会遮挡容器外的元素。

## 何时使用 / 何时不用

- 用：图表首次加载、切换维度/时间范围需要重新请求时。
- 用：请求较慢（>300ms）且容器本身有明确区域，需要局部 loading 反馈。
- 用：需要统一各图表的加载样式（走同一套 `showLoading` 参数）。
- 不用：请求很快（<100ms）时会闪一下，反而干扰，改用骨架屏或延迟显示。
- 不用：整页数据都在加载，用页面级 loading 更合适。
- 不用：需要进度百分比，ECharts 的 loading 不支持进度，用自定义 DOM。

## 关键配置 / API

| 方法                                                                           | 说明与取值                         | 默认值或注意事项                         |
| ------------------------------------------------------------------------------ | ---------------------------------- | ---------------------------------------- |
| `showLoading(type?, opts?)`                                                    | 显示遮罩，`type` 默认 `'default'`  | 部分版本支持其他内置类型，以安装版本为准 |
| `opts.text`                                                                    | 提示文字                           | 默认空；建议写「加载中」或业务文案       |
| `opts.color`                                                                   | 动画主色                           | 需与主题色协调                           |
| `opts.textColor`                                                               | 文字颜色                           | 深色遮罩上需改为浅色                     |
| `opts.maskColor`                                                               | 遮罩背景色                         | 默认半透明白；深色主题需调整             |
| `opts.fontSize` / `opts.showSpinner` / `opts.spinnerRadius` / `opts.lineWidth` | 文字大小、是否显示转圈、半径、线宽 | 小容器需缩小 `spinnerRadius`             |
| `hideLoading()`                                                                | 移除遮罩                           | 必须与 `showLoading` 成对调用            |
| `opts.zlevel`                                                                  | 遮罩层级                           | 以安装版本为准                           |

## 使用规范

1. 与组件注册无关；但容器漏注册图表时，即使 `hideLoading` 之后也是空白，排查 loading 结束后无内容要先查注册与数据。
2. 容器高度确定；遮罩跟随画布尺寸，容器为 0 时看不到 loading，用户只看到空白。
3. 实例存 `shallowRef`/`useRef`，卸载前先 `hideLoading()` 再 `dispose()`；如果请求回来时组件已卸载，不要再调用任何实例方法。
4. `ResizeObserver` 触发 `resize()` 时遮罩会自动跟随；不需要为 loading 单独处理尺寸。
5. 坑：忘记 `hideLoading()` 会让遮罩永久常驻，图看起来「一直加载中」，是最常见的低级问题。
6. 坑：`dispose()` 后旧实例上的 `hideLoading()` 作用不到新实例；重建实例的流程里要在新实例上重新管理 loading。
7. 坑：请求失败分支常常漏写 `hideLoading()`，必须在 `finally` 中统一隐藏。
8. 坑：遮罩层级高于图表内容，会挡住 tooltip 与点击；数据未就绪时也不应允许交互，但要在数据到达后及时隐藏。

## 反例

```ts
// 错误：只处理成功分支，请求失败时遮罩一直盖着
chart.showLoading('default', { text: '加载中' })
const data = await fetchData()
chart.hideLoading()
```

```ts
// 错误：实例重建后对旧实例 hideLoading，新实例仍显示遮罩
oldChart.dispose()
```

## 示例

```ts
import * as echarts from 'echarts/core'

const chart = echarts.init(document.getElementById('chart')!, undefined, { renderer: 'canvas' })

async function load(seriesIndex = 0) {
  chart.showLoading('default', {
    text: '加载中',
    color: '#3f7ef7',
    textColor: '#5b6478',
    maskColor: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    showSpinner: true,
    spinnerRadius: 10,
    lineWidth: 2,
  })

  try {
    const data = await fetchData()
    if (chart.isDisposed()) return // 请求期间组件可能已卸载
    chart.setOption({ series: [{ type: 'line', data }] }, { lazyUpdate: false })
  } finally {
    if (!chart.isDisposed()) chart.hideLoading() // 失败也要隐藏
  }
}

function destroy() {
  chart.hideLoading() // 先隐藏，避免残留
  chart.dispose()
}
```
