---
skill: echarts
title: echarts.init(dom, theme?, { renderer, devicePixelRatio, locale })
category: 实例 API
names: [echarts.init(dom, theme?, { renderer, devicePixelRatio, locale })]
summary: 在容器上创建图表实例，选定主题、渲染器、像素比与语言，尺寸来自容器。
---

# `echarts.init(dom, theme?, { renderer, devicePixelRatio, locale })`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

`init` 是实例生命的起点：绑定容器 DOM、确定渲染后端（Canvas/SVG）、应用主题与语言、读取容器宽高生成画布。它的参数一旦确定，后续不可变更——换主题、换渲染器都必须 `dispose` 后重新 `init`。实例尺寸完全来自容器，因此「容器没有高度」是初始化后空白的第一原因。

## 何时使用 / 何时不用

- 用：任何图表首次挂载时（客户端、容器已可见且有尺寸）。
- 用：需要 `renderer: 'svg'` 获得可选中文字/更清晰的矢量输出。
- 用：需要 `devicePixelRatio` 控制高分屏清晰度与内存开销。
- 用：需要 `locale` 切换内置文案语言（如 toolbox 提示）。
- 不用：SSR 服务端直接调用（没有 `document`），改用 `echarts/ssr` 输出 SVG 字符串。
- 不用：已存在实例时重复 `init`，先用 `getInstanceByDom` 复用。

## 关键配置 / API

| 参数                           | 说明与取值               | 默认值或注意事项                                           |
| ------------------------------ | ------------------------ | ---------------------------------------------------------- |
| `dom`                          | 容器元素或 `null`        | 必须已有确定尺寸；`null` 时返回空实例                      |
| `theme`                        | 已注册的主题名或主题对象 | 默认内置主题；必须 `registerTheme` 之后传入                |
| `opts.renderer`                | `'canvas'`/`'svg'`       | 默认 `'canvas'`；大数据用 canvas，清晰文字用 svg           |
| `opts.devicePixelRatio`        | 像素比                   | 默认取 `window.devicePixelRatio`，设更大会更清晰也更吃内存 |
| `opts.width` / `height`        | 显式指定尺寸（像素）     | 覆盖容器尺寸，后续 `resize` 会以容器为准                   |
| `opts.locale`                  | 语言，如 `'ZH'`/`'EN'`   | 需先注册语言包，以安装版本为准                             |
| `opts.useDirtyRect`            | 局部重绘优化             | 默认 `false`；高频局部更新场景可开启                       |
| `opts.initLayout` / `ssr` 相关 | 服务端渲染辅助参数       | 以安装版本为准                                             |

## 使用规范

1. 所有 `echarts.use()` 必须在 `init` 之前完成；漏注册的图表/组件不会报错，只表现为空白或部分不渲染。
2. 容器必须有确定高度（`height: 320px` 之类），`init` 前判断 `clientHeight > 0`，否则生成 0 尺寸画布，之后即使容器变大也不会自动恢复。
3. 实例存 `shallowRef`/`useRef`，绝不放进深度响应式对象（Proxy 代理会导致严重性能问题），卸载时 `dispose()`。
4. 用 `ResizeObserver` 监听容器并 `resize()`；`init` 之后主题、渲染器都不可变，切换必须销毁重建。
5. 坑：容器 `clientHeight` 为 0（隐藏 Tab、`v-show=false`、flex 未撑开）时初始化会得到空白图表，必须等容器可见再 `init`。
6. 坑：同一 DOM 上重复 `init` 会告警并留下旧实例，正确做法是 `getInstanceByDom` 复用或先 `dispose`。
7. 坑：`renderer: 'svg'` 下 `getDataURL({ type: 'png' })` 不可用，需用 `type: 'svg'`，且大数据量下 SVG 节点过多会明显变慢。
8. 坑：`devicePixelRatio` 过大（如 3）在超大图表上会让 canvas 内存翻数倍，弱机型可能直接崩溃。

## 反例

```ts
// 错误：容器在隐藏 Tab 中初始化，得到 0 尺寸画布
const chart = echarts.init(document.getElementById('chart')!)
```

```ts
// 错误：同一容器重复 init，告警并残留旧实例
echarts.init(dom)
echarts.init(dom)
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

// 1) 注册必须在 init 之前
echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

const dom = document.getElementById('chart') as HTMLDivElement

// 2) 容器必须有确定高度，否则不要初始化
if (dom.clientHeight > 0) {
  const chart = echarts.init(dom, 'brand', {
    // theme 需已 registerTheme
    renderer: 'canvas', // 大数据用 canvas
    devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2), // 控制内存
    width: undefined,
    height: undefined, // 留空则读容器尺寸
  })

  const observer = new ResizeObserver(() => chart.resize())
  observer.observe(dom)

  chart.setOption({
    xAxis: { type: 'category', data: ['A', 'B'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [3, 5] }],
  })
}
```
