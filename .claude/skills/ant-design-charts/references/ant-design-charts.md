---
skill: ant-design-charts
title: @ant-design/charts
category: 包选择
names: [@ant-design/charts]
summary: 聚合包，一次引入统计图、关系图与地图，体积最大，只适合混合页面
---

# `@ant-design/charts`

> 返回目录：[index.md](../index.md)

## 用途

`@ant-design/charts` 是把 `@ant-design/plots`（统计图）、`@ant-design/graphs`（关系图）、`@ant-design/maps`（地图）三层能力合并导出的聚合包，`import { Line, Graph, ChoroplethMap } from '@ant-design/charts'` 即可同时拿到三类组件。它解决的是"同一页面既要统计图又要关系图/地图"的导入便利问题，代价是打包体积与依赖数量显著增加。

## 何时使用 / 何时不用

- 用：单个页面/单个微前端模块同时需要统计图、关系图、地图，且已经接受该模块体积。
- 用：快速原型、内部工具、演示 demo，需要最少的依赖管理成本。
- 用：接入方只允许一个图表依赖，无法分别安装 plots / graphs / maps。
- 不用：项目里只有统计图，应该直接装 `@ant-design/plots`。
- 不用：对首屏体积敏感（C 端 H5、埋点看板），聚合包会把用不到的地图/图分析器一起带进构建产物。
- 不用：需要精细控制 graphs / maps 版本，聚合包的版本会同时锁定三者的版本。

## 关键配置

| 配置项   | 说明与取值                                  | 默认值或注意事项                                      |
| -------- | ------------------------------------------- | ----------------------------------------------------- |
| 具名导入 | `import { Line } from '@ant-design/charts'` | 组件属性与 plots 的同名组件基本一致，但版本随聚合包走 |
| `data`   | 图表数据源，对象数组或 `nodes` + `edges`    | 关系图与统计图数据结构不同，不要混传                  |
| 版本号   | 建议与 `@ant-design/plots` 对齐             | 聚合包与单包版本号不同步，混装易出现两套 G2           |
| 打包策略 | 需要 tree-shaking 时用按需包                | 聚合包内部仍有较大公共依赖，不能只靠摇树瘦身          |

## 使用规范

1. 统计图优先从 `@ant-design/plots` 引入；聚合包只作为"确实要混合"时的选择。
2. 同一仓库禁止同时存在聚合包的 `Line` 与 plots 的 `Line`，会出现两套 G2 实例、样式与主题互相污染。
3. 依赖版本锁在单包里，不要一个页面用聚合包、另一个页面用单包的不同大版本。
4. 2.x 配置（`colorField` / `axis`）与 1.x 配置（`seriesField` / `xAxis`）不要混写，聚合包不改变这条规则。
5. 用聚合包时先确认构建产物大小：地图与关系图分析器通常占体积大头，按需异步加载更稳。
6. SSR 场景下统计图与图分析器都依赖 DOM/Canvas，需要动态导入或仅客户端渲染。
7. 升级时同时验证三类组件：统计图看坐标轴、关系图看布局、地图看 GeoJSON 与区域字段。

## 反例

错误：项目里只有折线图，却引入聚合包。

```tsx
// 错误：为了一个 Line 把 graphs/maps 一起打进产物
import { Line } from '@ant-design/charts'
```

错误：聚合包与单包同时出现在依赖里，同页渲染两套 G2。

```tsx
// 错误：两套实例，主题与 tooltip 行为不一致
import { Line as LineA } from '@ant-design/charts'
import { Line as LineB } from '@ant-design/plots'
```

## 示例

```tsx
import { useMemo } from 'react'
// 混合页面：统计图 + 关系图同页，才值得用聚合包
import { Column, Graph } from '@ant-design/charts'

export default ({ metrics, graph }: { metrics: any[]; graph: any }) => {
  const columnConfig = useMemo(
    () => ({ data: metrics, xField: 'type', yField: 'value', autoFit: true }),
    [metrics],
  )

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <div style={{ width: 480, height: 320 }}>
        <Column {...columnConfig} />
      </div>
      {/* 关系图数据是 nodes + edges，与统计图结构完全不同 */}
      <div style={{ width: 480, height: 320 }}>
        <Graph data={graph} autoFit />
      </div>
    </div>
  )
}
```
