---
skill: echarts
title: chord
category: 图表类型：关系 / 层级 / 地理
names: [chord]
summary: 用圆环与弦带表达多对多实体间的双向流量强度，如部门互调。
---

# `chord`

> ECharts（echarts）· 分类：图表类型：关系 / 层级 / 地理
> 返回目录：[index.md](../index.md)

## 用途

和弦图：实体沿圆周排布为弧段，两两之间的关系用连接弧段的内侧弦带表示，弦宽编码流量。它是「矩阵型双向关系」的最佳载体，一眼能看出谁与谁往来最密、哪一方净流入。前提是关系本身可量化且总量守恒（有流入必有流出）。

## 何时使用 / 何时不用

- 用：多对多、双向可量化的关系（部门间人员互调、城市间迁徙、账户间转账）。
- 用：需要同时看「总量结构」（圆周弧长）与「两两强度」（弦宽）。
- 用：实体数 5~15，超过后弦带互相遮挡。
- 不用：关系是单向的（A 指向 B 而 B 不回流），用 `sankey`。
- 不用：只关心节点度数排名，用 `bar` 或 `graph` 更清晰。
- 不用：实体超过 20 个，弦带必然糊成一团，改用热力矩阵（`heatmap`）。

## 关键配置 / API

| 配置项 / 方法                         | 说明与取值                              | 默认值或注意事项                                     |
| ------------------------------------- | --------------------------------------- | ---------------------------------------------------- |
| `data` / `matrix`                     | 节点列表 + 关系：`links` 形式或邻接矩阵 | 两种写法二选一，混用会重复计算                       |
| `links[].source` / `target` / `value` | 关系的两端与强度                        | `value` 决定弦宽，方向需在 tooltip 说明              |
| `radius` / `center`                   | 圆环半径与圆心                          | 弦带需要圆心空间，内圈不要留太小                     |
| `padAngle`                            | 相邻弧段间隙（弧度）                    | 太小则弧段粘连，太大压缩弦宽                         |
| `label`                               | 弧段外侧标签                            | 实体名长时改用 `label.formatter` 截断 + tooltip 全称 |
| `itemStyle` / `lineStyle`             | 弧段与弦带样式，`lineStyle.opacity`     | 弦带透明度 0.3~0.5，否则交叉处看不清                 |
| `emphasis.focus`                      | `'self'`/`'adjacency'` 高亮             | 弦带交叉多时用 `'adjacency'` 只看相邻                |

## 使用规范

1. 是否可用 `chord` 取决于安装版本（官方主包是否内置以安装版本为准），社区常用 `echarts-chord` 扩展；升级依赖后要回归验证配置键。
2. 容器高度确定且接近正方形；和弦图按最小边计算半径，宽扁容器会让弦带挤压变形。
3. 实例存 `shallowRef`/`useRef`，卸载 `dispose()`；关系数据整体替换用 `notMerge: true`，避免旧弦带残留。
4. `ResizeObserver` 触发 `resize()`；标签在窄容器会溢出画布，需配合 `label.show: false` + tooltip。
5. 坑：流入与流出总量不平衡时（某节点只有出没有入），弧段宽度分配会失衡，视觉上误导；需在数据层补齐或显式说明口径。
6. 坑：同一对节点的双向关系若拆成两条 link，弦带会重叠成一条，必须区分正反向（颜色或 tooltip 文案）。
7. 坑：`links` 中引用了未在 `data` 中声明的节点名，关系会被静默丢弃，图上看不出问题但数据已缺失。
8. 版本不提供 `chord` 时，退化为 `graph` 的圆环布局 + 边线粗细表达强度，但会丢失弦带面积语义。

## 反例

```ts
// 错误：links 引用了未声明的节点，关系被静默丢弃
data: [{ name: '研发' }, { name: '市场' }],
links: [{ source: '研发', target: '销售', value: 12 }]
```

```ts
// 错误：同时给 data + matrix，两种关系来源重复计算
{ data: nodes, matrix: adjacency, links: [...], type: 'chord' }
```

## 示例

```ts
// 注意：chord 的可用性随 echarts 版本与扩展而异，若当前未提供该系列，
// 请改用 graph 的圆环布局近似，或安装 echarts-chord 扩展（以安装版本为准）
const option: echarts.EChartsCoreOption = {
  tooltip: { trigger: 'item', formatter: '{a} → {b}: {c} 人' },
  series: [
    {
      type: 'chord',
      radius: '68%',
      center: ['50%', '50%'],
      padAngle: 0.02,
      label: { fontSize: 12 },
      lineStyle: { opacity: 0.4, curveness: 0.5 }, // 弦带透明度，交叉处才看得清
      emphasis: { focus: 'adjacency' },
      data: [{ name: '研发' }, { name: '产品' }, { name: '市场' }, { name: '销售' }],
      links: [
        { source: '研发', target: '产品', value: 12 },
        { source: '产品', target: '研发', value: 3 }, // 反向关系必须单独一条
        { source: '市场', target: '销售', value: 9 },
        { source: '销售', target: '市场', value: 5 },
      ],
    },
  ],
}
```
