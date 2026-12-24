---
skill: echarts
title: xAxis
category: option 组件：坐标系与布局
names: [xAxis, yAxis]
summary: 定义直角坐标系的横纵轴类型与刻度，轴类型决定数据如何映射到屏幕。
---

# `xAxis` / `yAxis`

> ECharts（echarts）· 分类：option 组件：坐标系与布局
> 返回目录：[index.md](../index.md)

## 用途

`xAxis` / `yAxis` 是直角坐标系的两条轴，负责把数据值映射成屏幕坐标并绘制刻度。它们决定了类目是否等距、数值是否从 0 起、时间如何分档，是「图读起来对不对」的关键。对象形式是单轴，数组形式配合 `xAxisIndex`/`yAxisIndex` 做双轴或多栏。

## 何时使用 / 何时不用

- 用：`category` 轴：离散类目（渠道、月份、机型），`data` 必填且长度与系列数据对齐。
- 用：`value` 轴：连续数值，需要 `scale: true` 关掉 0 基线时使用。
- 用：`time` 轴：真实时间戳数据，自动按时间间隔分档。
- 用：`log` 轴：跨数量级的正数（流量、金额），不能有 0 或负值。
- 不用：极坐标场景用 `angleAxis`/`radiusAxis`，不用 `xAxis`/`yAxis`。
- 不用：纯网格无坐标轴（热力矩阵只作装饰）时可隐藏 `axisLine`/`axisTick`，但仍需轴存在。

## 关键配置 / API

| 配置项 / 方法                                   | 说明与取值                                      | 默认值或注意事项                              |
| ----------------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| `type`                                          | `'category'`/`'value'`/`'time'`/`'log'`         | 默认 `'category'`；类型选错会让数值被等距排列 |
| `data`                                          | 类目数组，仅 `category` 需要                    | 长度必须与系列数据一一对应，缺项会整体错位    |
| `boundaryGap`                                   | 类目是否留白，`true`/`false` 或 `['20%','20%']` | 默认 `true`；折线与时间轴建议 `false`         |
| `scale`                                         | 数值轴是否脱离 0 基线                           | 默认 `false`；响应时间、温度等应设 `true`     |
| `min`/`max`                                     | 轴范围，数字或 `'dataMin'`/`'dataMax'`          | 双轴对比时应显式固定，避免各自自适应          |
| `axisLabel.formatter`                           | 刻度文案，支持函数                              | 单位与缩写在此统一，勿改数据本身              |
| `axisLabel.interval` / `rotate` / `hideOverlap` | 标签显示密度、旋转角度、防重叠                  | 类目多时必配，否则标签糊成一片                |
| `splitLine` / `axisLine` / `axisTick`           | 网格线、轴线、刻度样式                          | 极简风格常关 `splitLine` 只留横向网格         |
| `inverse`                                       | 反向排列                                        | 排名图常用 `yAxis.inverse: true` 让第一名在上 |

## 使用规范

1. 按需注册 `GridComponent`；没有 `GridComponent` 时轴不渲染，系列也无处可画（静默空白）。
2. 容器高度确定，`grid` 为轴标签预留空间；否则 `axisLabel` 会被裁掉半截。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；轴配置变更 merge 即可，但轴数量变化要 `notMerge: true`。
4. `ResizeObserver` 触发 `resize()`；标签旋转角度在窄容器下应动态增大或改为省略。
5. 坑：`category` 轴的 `data` 与系列 `data` 长度不一致时，ECharts 不会报错，但数据会整体错位到错误的类目上。
6. 坑：数值轴端口默认从 0 开始，波动小的指标会被压成直线；`scale: true` 只应用于不含 0 语义的指标。
7. 坑：把连续数值写成 `category` 会让间距被等分（1、10、100 三档等距），斜率完全失真。
8. 坑：双 `yAxis` 时每个系列必须写 `yAxisIndex`，漏写默认 0，数据会被画到错误的量纲上。
9. 坑：`time` 轴的日期字符串必须是可被解析的格式（`'2024-06-01'` 或时间戳），非标准格式会静默退化为类目。

## 反例

```ts
// 错误：数值当类目轴，1/10/100 被等距排列，趋势完全失真
xAxis: { type: 'category', data: [1, 10, 100] }
```

```ts
// 错误：两个 yAxis 但系列没写 yAxisIndex，全部挤在左轴
yAxis: [{ type: 'value' }, { type: 'value' }],
series: [{ type: 'line', data: [1, 2] }, { type: 'bar', data: [100, 200] }]
```

## 示例

```ts
const option: echarts.EChartsCoreOption = {
  grid: { left: 56, right: 56, top: 40, bottom: 56, containLabel: true }, // 给标签留空间
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: ['6-01', '6-02', '6-03', '6-04'],
    boundaryGap: false, // 折线不留白，时间连续
    axisLabel: { hideOverlap: true }, // 类目多时防重叠
  },
  yAxis: [
    { type: 'value', name: '响应时间(ms)', scale: true }, // 不含 0 语义，脱离基线
    { type: 'value', name: '订单量', splitLine: { show: false } },
  ],
  series: [
    {
      name: 'P95',
      type: 'line',
      yAxisIndex: 0,
      showSymbol: false,
      sampling: 'lttb',
      data: [120, 132, 98, 142],
    },
    { name: '订单量', type: 'bar', yAxisIndex: 1, barMaxWidth: 18, data: [820, 932, 701, 1034] },
  ],
}
```
