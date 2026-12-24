---
skill: ant-design-charts
title: Rose
category: 占比类图表
names: [Rose]
summary: 极坐标玫瑰图，用角度表示占比、半径表示数值，类目控制在 8 个以内
---

# `Rose`

> Ant Design Charts（@ant-design/plots 等）· 分类：占比类图表 · [返回目录](../index.md)

## 用途

玫瑰图把类目排布在极坐标上：每个类目占一个扇区（角度），扇区的半径表示数值大小。它比饼图多了一个「量级」维度，适合既要看构成占比、又要看各类目绝对量差异的场景，例如各渠道销售额构成、各区域订单量对比。

## 何时使用 / 何时不用

- 用：类目 5~8 个，需要同时读占比与量级差异。
- 用：想突出「某类目特别大」的视觉冲击（半径差异明显）。
- 用：仪表盘入口级的概览图，后续可下钻到明细。
- 不用：需要精确比较数值，改 `Bar` / `Column`，人眼对角度与半径的判断都不如长度准确。
- 不用：类目超过 8 个，扇区过窄、标签互相遮挡，改 `Bar` 或先聚合 Top N。
- 不用：类目之间是连续时间关系，用 `Line` / `Area`。
- 不用：只有一个占比（如完成率），用 `Liquid` / `Gauge`。

## 关键配置

| 配置项        | 说明与取值                          | 默认值或注意事项                        |
| ------------- | ----------------------------------- | --------------------------------------- |
| `data`        | 对象数组，每项一个类目              | 必填，先按数值排序再传入，避免扇区乱序  |
| `xField`      | 类目字段名                          | 必须与 `data` 的 key 完全一致           |
| `yField`      | 数值字段名                          | 决定扇区半径，不能含负数                |
| `colorField`  | 按该字段分色                        | 单层玫瑰图只传 `xField` + `yField` 即可 |
| `radius`      | 扇形占绘图区的半径比例（0~1）       | 控制整体大小，留出标签空间              |
| `innerRadius` | 内圈半径比例，大于 0 即变成空心玫瑰 | 中间要放汇总数字时设 `0.3~0.5`          |
| `legend`      | 图例位置与朝向                      | 类目多时放右侧竖向排列                  |
| `axis`        | 极坐标轴与刻度标签                  | 标签过长时用 `labelFormatter` 截断      |

具体配置名与默认值以安装版本的官方文档与类型声明为准，不同大版本之间存在差异。

## 使用规范

1. 传入前按 `yField` 降序排序，玫瑰图的扇区顺序直接决定可读性，乱序会让同类构成图看起来毫无规律。
2. 类目控制在 8 个以内，多出的合并为「其他」；扇区过窄时标签必然重叠，靠旋转标签解决不了。
3. 半径与数值的映射会放大视觉差异：数值差 2 倍时面积差 4 倍，不要把玫瑰图用于「差异很小但必须精确」的判断。
4. 空心玫瑰（`innerRadius > 0`）中间区域可放总计数字，但要用 `annotations` 或外层 HTML 叠加，图表本身不提供中心文本。
5. 数值为 0 或空的类目要过滤，否则会出现无法点击、标签堆在圆心的异常扇区。
6. 与 `Pie` 的分工：只看占比用 `Pie`，同时看量级用 `Rose`；同一看板里不要混用两种占比图，读者需要重新学习编码方式。
7. 深色大屏下扇区之间要留白（描边），否则相邻同色系扇区会连成一片。

## 反例

```ts
// 错误：类目 20 个，扇区细如发丝，标签全部重叠
const config = {
  data: twentyCategories,
  xField: 'channel',
  yField: 'amount',
}

// 错误：数据未排序，扇区大小忽大忽小，看不出构成规律
const config2 = { data: raw, xField: 'channel', yField: 'amount' }
```

## 示例

```ts
import { Rose } from '@ant-design/plots';

// 先按数值降序，保证扇区从大到小排列
const data = [
  { channel: '线上商城', amount: 4200 },
  { channel: '线下门店', amount: 3100 },
  { channel: '代理渠道', amount: 1800 },
  { channel: '其他', amount: 600 },
].sort((a, b) => b.amount - a.amount);

const config = {
  data,
  xField: 'channel',
  yField: 'amount',
  radius: 0.9,
  innerRadius: 0.35, // 空心，便于叠加总计
  legend: { position: 'right' },
  axis: {
    x: { labelFormatter: (text: string) => (text.length > 4 ? `${text.slice(0, 4)}…` : text) },
  },
};

export default () => <Rose {...config} />;
```
