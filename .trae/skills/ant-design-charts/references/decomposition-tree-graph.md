---
skill: ant-design-charts
title: DecompositionTreeGraph
category: 关系图（@ant-design/graphs）
names: [DecompositionTreeGraph]
summary: 指标分解树，从单一根因逐层下钻量化拆解，节点显示指标值
---

# `DecompositionTreeGraph`

> Ant Design Charts（@ant-design/graphs）· 分类：关系图（@ant-design/graphs） · [返回目录](../index.md)

## 用途

把一个总量指标按业务口径逐层拆解：根节点是总量（总收入），子节点是分解维度（产品线 → 渠道 → 区域），每个节点上直接显示指标值与环比。它适合「解释一个数字是怎么来的」这类分析场景，比普通树图多了指标卡片的展示能力。

## 何时使用 / 何时不用

- 用：需要向业务方解释总量构成（收入拆解、成本拆解、流量来源拆解）。
- 用：拆解层级 2~4 层，每层有明确互斥的业务维度。
- 用：节点需要展示数值、占比、同比等多个指标。
- 不用：只是展示层级关系、没有量化指标，用 `IndentedTree` 或 `Tree`。
- 不用：节点之间是多对多引用关系（一个渠道属于多个区域），用 `Graph` / `Sankey`。
- 不用：层级超过 5 层或节点超过 100 个，画布无法阅读，改为逐层下钻的表格。
- 不用：需要按流程前后顺序表达，用 `FlowGraph`。

## 关键配置

| 配置项          | 说明与取值                                                   | 默认值或注意事项                                                 |
| --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `data`          | 单根节点的树：`{ id, value, children }`                      | 必须是**一个对象**，传数组会渲染多根                             |
| `nodeCfg.title` | 节点标题容器样式与取值字段                                   | 通常是业务名称（产品线名）                                       |
| `nodeCfg.value` | 节点指标容器样式与格式化函数                                 | 数值格式化（千分位、单位）在这里做，字段名以安装版本类型声明为准 |
| `nodeCfg.size`  | 节点宽高                                                     | 指标多时加高，避免文字截断                                       |
| `edgeCfg`       | 连线样式与箭头                                               | 拆解方向从上到下，箭头方向保持默认                               |
| `behaviors`     | 交互行为，如 `zoom-canvas`、`drag-canvas`、`collapse-expand` | 节点多时开启画布缩放与折叠                                       |
| `layout`        | 布局算法与方向                                               | 默认自上而下紧凑树，方向以版本支持为准                           |
| `autoFit`       | 自适应容器                                                   | 弹窗、抽屉内必须开，否则宽度不够                                 |
| `onReady`       | 拿到 graph 实例                                              | 需要命令式 `fitView()`、导出图片时用                             |

## 使用规范

1. `data` 必须是单个根节点对象，多个根会让布局算出并排的多棵树，与「总量拆解」的语义冲突。
2. 每层子节点之和要与父节点口径一致（或明确标注「其他」），否则业务方会质疑数据准确性。
3. 指标值在 `nodeCfg.value.formatter` 里统一格式化：金额千分位 + 单位、百分比保留一位，不要在数据里预先拼字符串，后续无法参与计算。
4. 节点里展示的指标控制在 2~3 个（值、占比、同比），字段再多就改成点击节点看详情。
5. 层级 ≤ 4、单层节点 ≤ 10：超出后用 `behaviors` 的折叠能力，或改为逐层下钻。
6. 容器必须有确定高度（如 `height: 480` 或父级 `flex: 1`），`autoFit` 才能算出可用空间，否则画布高度为 0。
7. 组件卸载时如果手动用过 graph 实例（`onReady`），要确保不持有过期引用，重新渲染后需要重新获取。
8. 拆解维度必须互斥且穷尽，否则同一个金额会在多个分支重复计算。

## 反例

```ts
// 错误：data 传数组，渲染出多棵树，看不出总量拆解
<DecompositionTreeGraph data={nodes} />;

// 错误：数据里把数值预先拼成 '1,234 万元'，无法再做占比与排序
const data = { id: 'root', value: { title: '总收入', value: '1,234 万元' }, children: [] };

// 错误：容器没有高度，autoFit 后画布高度为 0，图表空白
<div><DecompositionTreeGraph data={data} autoFit /></div>;
```

## 示例

```tsx
import { DecompositionTreeGraph } from '@ant-design/graphs'

interface Node {
  id: string
  value: { title: string; value: number; ratio: string }
  children?: Node[]
}

const data: Node = {
  id: 'total',
  value: { title: '总收入', value: 12340000, ratio: '100%' },
  children: [
    { id: 'line-a', value: { title: '产品线 A', value: 7400000, ratio: '60%' } },
    {
      id: 'line-b',
      value: { title: '产品线 B', value: 4940000, ratio: '40%' },
      children: [
        { id: 'b-online', value: { title: '线上', value: 3200000, ratio: '65%' } },
        { id: 'b-store', value: { title: '门店', value: 1740000, ratio: '35%' } },
      ],
    },
  ],
}

const config = {
  data,
  autoFit: true,
  nodeCfg: {
    title: {
      containerStyle: { fill: '#fff' },
      style: { fontSize: 12, fill: '#8c8c8c' },
    },
    value: {
      // 数值统一在这里格式化，原始数据保持数字
      formatter: (text: number) => `¥${(text / 10000).toFixed(1)} 万`,
      style: { fontSize: 14, fill: '#262626' },
    },
    size: [180, 64],
  },
  edgeCfg: { type: 'cubic-horizontal' },
  // 节点多时开启缩放与折叠，保证画布可读
  behaviors: ['zoom-canvas', 'drag-canvas', 'collapse-expand'],
}

// 容器必须有确定高度
export default () => (
  <div style={{ height: 480 }}>
    <DecompositionTreeGraph {...config} />
  </div>
)
```
