---
skill: echarts
title: echarts-gl
category: 图表类型：扩展包
names:
  [echarts-gl, bar3D, line3D, scatter3D, surface, map3D, globe, graphGL, flowGL, linesGL, scatterGL]
summary: 在 WebGL 上渲染三维图表与超大规模散点/线，需单独引入并注册三维坐标系。
---

# `echarts-gl` / `bar3D` / `line3D` / `scatter3D` / `surface` / `map3D` / `globe` / `graphGL` / `flowGL` / `linesGL` / `scatterGL`

> ECharts（echarts）· 分类：图表类型：扩展包
> 返回目录：[index.md](../index.md)

## 用途

ECharts GL 把渲染后端从 Canvas 换成 WebGL，提供两类能力：三维图表（`bar3D`、`scatter3D`、`line3D`、`surface`、`map3D`、`globe`）与大规模二维渲染（`scatterGL`、`linesGL`、`graphGL`、`flowGL`）。前者用于表达第三个空间维度（经纬度 + 高度、时间 + 两指标 + 值），后者用于十万级点/线的实时渲染。

## 何时使用 / 何时不用

- 用：数据天然有第三个连续维度，且三维视角能带来新洞察（地球航线、曲面拟合）。
- 用：散点或线数量在十万级，Canvas 渲染已无法交互。
- 用：大屏展示需要空间感与旋转交互的三维场景。
- 不用：普通二维对比，三维会引入遮挡与透视误差，用 `bar`/`scatter`。
- 不用：移动端低端机或无 WebGL 支持的环境，必须有降级方案。
- 不用：需要精确读数或导出高质量图片，三维投影下读数不可靠。

## 关键配置 / API

| 配置项 / 方法                     | 说明与取值                                          | 默认值或注意事项                                         |
| --------------------------------- | --------------------------------------------------- | -------------------------------------------------------- |
| 引入方式                          | 单独安装并在主包之后引入 `echarts-gl`               | 需与 echarts 主包版本匹配，以安装版本为准                |
| `grid3D`                          | 三维直角坐标系，`boxWidth`/`boxDepth`/`viewControl` | 对应 `bar3D`/`scatter3D`/`line3D`                        |
| `geo3D` / `globe`                 | 三维地理坐标系 / 地球                               | 对应 `map3D`、`scatter3D`（`coordinateSystem: 'geo3D'`） |
| `xAxis3D` / `yAxis3D` / `zAxis3D` | 三维坐标轴                                          | `type` 取 `'value'`/`'category'`/`'time'`/`'log'`        |
| `viewControl`                     | `alpha`/`beta`/`distance`/`autoRotate`              | 控制初始视角与自动旋转                                   |
| `shading`                         | `'color'`/`'lambert'`/`'realistic'`                 | `surface` 常用 `'lambert'` 体现曲面起伏                  |
| `postEffect`                      | 后处理（如 `bloom`、`SSAO`）                        | 开启会显著增加 GPU 负载                                  |
| `large`（GL 系列）                | GL 专用的大数据渲染参数                             | 以安装版本为准，与二维 `large` 语义不同                  |

## 使用规范

1. 先注册主包（`echarts/core` + `use`），再引入 `echarts-gl`；三维图表还需 `grid3D`/`geo3D`/`globe` 等坐标系配置块，缺一则不渲染。
2. 容器高度确定；WebGL 画布需要 `clientHeight > 0`，隐藏容器初始化会得到空白且不报错。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；WebGL 上下文数量有限，频繁创建不释放会导致上下文丢失（黑屏）。
4. `ResizeObserver` 触发 `resize()`；三维视图同时涉及相机比例，容器比例突变时需重设 `viewControl.distance`。
5. 坑：移动端与部分集显 GPU 兼容性差，必须有降级到二维 `scatter`/`map` 的方案，并检测 WebGL 支持。
6. 坑：`graphGL`/`linesGL` 的部分交互（高亮、tooltip 精细命中）与 `getDataURL` 导出受限，导出前要评估是否可用。
7. 坑：`postEffect`、`SSAO`、`bloom` 等后处理在低端设备上帧率骤降，大屏长时间运行建议关闭。
8. 坑：三维坐标轴的类型与数据维度必须严格对应，`zAxis3D` 缺失时 `bar3D` 会按 0 高度铺平，看不出立体效果。
9. 大数据场景关闭 `animation` 与 `autoRotate`，避免与数据刷新抢帧。

## 反例

```ts
// 错误：用了 bar3D 但没配 grid3D，三维柱无法渲染
series: [{ type: 'bar3D', data: [[0, 0, 5]] }]
```

```ts
// 错误：容器在隐藏 Tab 中初始化，WebGL 画布尺寸为 0，切换后黑屏
const chart = echarts.init(hiddenDiv) // 应先等容器可见再 init
```

## 示例

```ts
import * as echarts from 'echarts/core'
import { Bar3DChart, Scatter3DChart } from 'echarts-gl/charts'
import { Grid3DComponent } from 'echarts-gl/components'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([Bar3DChart, Scatter3DChart, Grid3DComponent, TooltipComponent, CanvasRenderer])

const option: echarts.EChartsCoreOption = {
  tooltip: {},
  grid3D: {
    boxWidth: 120,
    boxDepth: 120,
    boxHeight: 80,
    viewControl: { alpha: 25, beta: 40, distance: 220, autoRotate: false }, // 固定视角省 GPU
    light: { main: { intensity: 1.2 }, ambient: { intensity: 0.4 } },
  },
  xAxis3D: { type: 'category', data: ['A', 'B', 'C'] },
  yAxis3D: { type: 'category', data: ['Q1', 'Q2', 'Q3'] },
  zAxis3D: { type: 'value' },
  series: [
    {
      type: 'bar3D',
      shading: 'lambert', // 立体感更好，开销略高
      data: [
        [0, 0, 5],
        [0, 1, 8],
        [0, 2, 6],
        [1, 0, 7],
        [1, 1, 4],
        [1, 2, 9],
        [2, 0, 3],
        [2, 1, 6],
        [2, 2, 7],
      ],
    },
  ],
}
```
