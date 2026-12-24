---
skill: echarts
title: echarts.getInstanceByDom
category: 实例 API
names: [echarts.getInstanceByDom, registerTheme, registerMap, getMap]
summary: 复用已存在的实例，并全局注册主题与地图数据，供 init 与 series.map 使用。
---

# `echarts.getInstanceByDom` / `registerTheme` / `registerMap` / `getMap`

> ECharts（echarts）· 分类：实例 API
> 返回目录：[index.md](../index.md)

## 用途

这四个全局方法负责「实例与全局资源」的管理：`getInstanceByDom(dom)` 找回容器上已存在的实例，避免重复 `init`；`registerTheme(name, theme)` 注册自定义主题供 `init` 使用；`registerMap(name, geoJson)` 注册地图数据供 `series.map`/`geo.map` 使用；`getMap(name)` 查询地图是否已注册。它们都是进程级全局状态，写错不会报错，只会静默不生效。

## 何时使用 / 何时不用

- 用：组件可能被多次挂载（HMR、弹窗重复打开），需要先复用已有实例再决定是否重建。
- 用：项目有统一设计规范，需要 `registerTheme` 注册品牌配色。
- 用：使用 `map`/`geo` 系列前注册 GeoJSON，并用 `getMap` 做幂等判断。
- 不用：需要换主题时，`registerTheme` 之后仍必须 `dispose` + 重新 `init`，不能直接改。
- 不用：单个图表只为临时改颜色，直接写 `option` 中的 `color`/`itemStyle` 即可。
- 不用：地图只需一次渲染且已由构建脚本预注册，重复调用 `registerMap` 没有必要。

## 关键配置 / API

| 方法                                 | 说明与取值                                 | 默认值或注意事项                           |
| ------------------------------------ | ------------------------------------------ | ------------------------------------------ |
| `echarts.getInstanceByDom(dom)`      | 返回该容器上的实例或 `undefined`           | 用于幂等初始化，避免重复 `init` 告警       |
| `echarts.registerTheme(name, theme)` | 注册主题对象                               | 必须在 `init(dom, name)` 之前调用          |
| `echarts.registerMap(name, geoJson)` | 注册地图，`name` 即 `series.map` 的值      | 同名重复注册会覆盖，可能引发告警           |
| `echarts.getMap(name)`               | 查询已注册地图，返回地图记录或 `undefined` | 用它做幂等判断，避免重复注册               |
| `echarts.registerLocale`（相关）     | 注册语言包                                 | 与 `init` 的 `locale` 参数配合，以版本为准 |

## 使用规范

1. 这些方法属于主包能力，无需 `use` 注册；但使用地图的系列仍要注册 `MapChart`/`GeoComponent`。
2. 容器高度确定；`getInstanceByDom` 拿到的实例尺寸仍取决于容器，容器隐藏时会得到 0 尺寸。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；`getInstanceByDom` 返回的实例可能是上一次未销毁的残留，务必确认其来源。
4. `ResizeObserver` 触发 `resize()`；复用实例后同样需要尺寸监听，不要因为「复用了」就省略。
5. 坑：地图名拼写不一致（`registerMap('china-map')` vs `series.map: 'china'`）会静默空白，没有任何报错。
6. 坑：`registerTheme` 必须在 `init` 之前；已经 `init` 的实例改主题只能 `dispose` 后重建。
7. 坑：多次调用 `registerMap` 注册同名地图会覆盖全局缓存，正在使用该地图的旧实例可能显示异常，建议用 `getMap` 判断后跳过。
8. 坑：`getInstanceByDom` 在容器被替换（如 v-if 重新渲染）后返回 `undefined`，此时旧实例已挂在不存在的 DOM 上，需要主动 `dispose`。

## 反例

```ts
// 错误：注册名与 series.map 不一致，地图空白且无报错
echarts.registerMap('china-map', geoJson)
series: [{ type: 'map', map: 'china' }]
```

```ts
// 错误：init 之后才注册主题，当前实例不会应用
const chart = echarts.init(dom)
echarts.registerTheme('brand', theme)
```

## 示例

```ts
import * as echarts from 'echarts/core'

// 1) 自定义主题：必须在 init 之前注册
echarts.registerTheme('brand', {
  color: ['#3f7ef7', '#37a86b', '#f5a623', '#e5463d'],
  backgroundColor: '#fff',
  textStyle: { fontFamily: 'PingFang SC, sans-serif' },
})

// 2) 地图注册做幂等判断，避免重复覆盖全局缓存
if (!echarts.getMap('china')) {
  echarts.registerMap('china', geoJson as any)
}

function getOrCreate(dom: HTMLDivElement): echarts.ECharts {
  // 3) 复用已存在的实例，避免重复 init 告警
  const existed = echarts.getInstanceByDom(dom)
  if (existed) return existed
  return echarts.init(dom, 'brand', { renderer: 'canvas' })
}

const chart = getOrCreate(document.getElementById('chart') as HTMLDivElement)
chart.setOption({ series: [{ type: 'map', map: 'china', data: [] }] }) // 名称与注册名一致
```
