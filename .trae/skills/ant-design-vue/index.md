# Ant Design Vue 目录

> 选型索引：先在本文件确认「用哪个」，再打开 `references/<file>.md` 看该条目的完整规范。
> 何时使用、通用规范、代码模板与自检清单见 [SKILL.md](SKILL.md)；本文件只负责"用哪个"，具体写法见对应 reference。

## 通用 General

| 组件 / API                                 | 用途摘要                                                                                          | 文件                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `Affix`                                    | 吸顶工具栏用它，:offset-top 与页头高度保持一致                                                    | [affix.md](references/affix.md)                     |
| `App`                                      | 在 ConfigProvider 内包一层 App，供 App.useApp() 拿到带主题与 locale 的 message/modal/notification | [app.md](references/app.md)                         |
| `Button`                                   | 主操作用 type="primary"，异步用 :loading，表单提交按钮写 html-type="submit" 交给 a-form 处理      | [button.md](references/button.md)                   |
| `ConfigProvider`                           | 根节点统一配置 locale、theme、prefixCls                                                           | [config-provider.md](references/config-provider.md) |
| `FloatButton`                              | 全局快捷入口（回到顶部、帮助）固定在右下角，注意与内容区留出安全间距                              | [float-button.md](references/float-button.md)       |
| `Icon`                                     | 图标从 @ant-design/icons-vue 具名导入，尺寸用 :style="{ fontSize: '16px' }" 或外层 font-size      | [icon.md](references/icon.md)                       |
| `Typography` / `Title/Text/Paragraph/Link` | 标题用 Title :level，次要信息用 Text type="secondary"，删除线用 Text delete，外链用 Link href     | [typography.md](references/typography.md)           |
| `Watermark`                                | 敏感页水印用 content + :font，包裹整个内容区                                                      | [watermark.md](references/watermark.md)             |

## 反馈 Feedback

| 组件 / API     | 用途摘要                                                             | 文件                                          |
| -------------- | -------------------------------------------------------------------- | --------------------------------------------- |
| `Alert`        | 页面级提示用 type + show-icon，可关闭时 @close 记住状态              | [alert.md](references/alert.md)               |
| `Drawer`       | 侧滑表单用 :open 受控 + destroyOnClose，宽度按内容定                 | [drawer.md](references/drawer.md)             |
| `Message`      | 轻量反馈用 message.success()，一次操作只提示一条                     | [message.md](references/message.md)           |
| `Modal`        | :open 受控 + @ok/@cancel，提交期间 :confirm-loading 防重复           | [modal.md](references/modal.md)               |
| `Notification` | 需要更多信息的异步结果用 notification.open({ message, description }) | [notification.md](references/notification.md) |
| `Popconfirm`   | 行内二次确认用 title + @confirm，危险操作用 okType="danger           | [popconfirm.md](references/popconfirm.md)     |
| `Progress`     | :percent（0~100）+ status 表达成功/异常                              | [progress.md](references/progress.md)         |
| `Result`       | 结果页用 status + title + extra 操作区                               | [result.md](references/result.md)             |
| `Skeleton`     | 首屏骨架用 :rows/:avatar，形状贴近真实内容                           | [skeleton.md](references/skeleton.md)         |
| `Spin`         | 局部加载用 :spinning 包裹内容区                                      | [spin.md](references/spin.md)                 |

## 导航 Navigation

| 组件 / API   | 用途摘要                                                                    | 文件                                        |
| ------------ | --------------------------------------------------------------------------- | ------------------------------------------- |
| `Anchor`     | 长文档目录用它，items 的 href 必须与目标元素 id 一致，:offsetTop 对齐固定头 | [anchor.md](references/anchor.md)           |
| `Breadcrumb` | items 配置面包屑，最后一级不传 href                                         | [breadcrumb.md](references/breadcrumb.md)   |
| `Dropdown`   | 更多操作用 #overlay 插槽承载菜单，trigger 显式声明                          | [dropdown.md](references/dropdown.md)       |
| `Menu`       | 侧边导航用 mode="inline" + :selectedKeys 受控绑当前路由                     | [menu.md](references/menu.md)               |
| `PageHeader` | 详情页头部用它，@back 里显式 router.push 回列表                             | [page-header.md](references/page-header.md) |
| `Pagination` | 独立分页用受控 :current/:pageSize/:total + @change                          | [pagination.md](references/pagination.md)   |
| `Steps`      | 流程进度用 :current（从 0 开始），异常步骤给 status="error                  | [steps.md](references/steps.md)             |
| `Tabs`       | 页内多视图用 v-model:activeKey 受控，内容用 items 配置                      | [tabs.md](references/tabs.md)               |

## 组合式 API / Hooks

| 组件 / API                                                      | 用途摘要                                                                                   | 文件                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `@ant-design/icons-vue`                                         | 具名导入 SearchOutlined、PlusOutlined，或用 :component 动态渲染                            | [ant-design-icons-vue.md](references/ant-design-icons-vue.md)       |
| `App.useApp()`                                                  | 需要 message/modal/notification 时从上下文取，随主题与 locale 变化                         | [app-use-app.md](references/app-use-app.md)                         |
| `ConfigProvider.config()`                                       | 全局设置 prefixCls/theme/iconPrefixCls，在入口文件调用一次                                 | [config-provider-config.md](references/config-provider-config.md)   |
| `Form.Item.useStatus()`                                         | 仅在自研表单控件内读取 status/errors 做样式适配                                            | [form-item-use-status.md](references/form-item-use-status.md)       |
| `Form.useForm()`                                                | 需要在 script 中操作表单时用，const [form] = Form.useForm() 后 await form.validateFields() | [form-use-form.md](references/form-use-form.md)                     |
| `message` / `notification` / `Modal`                            | 只用于脱离组件树的极简场景（如 axios 拦截器）                                              | [message-1.md](references/message-1.md)                             |
| `theme.defaultAlgorithm` / `darkAlgorithm` / `compactAlgorithm` | 通过 ConfigProvider 的 theme.algorithm 组合应用（可传数组）                                | [theme-default-algorithm.md](references/theme-default-algorithm.md) |
| `theme.useToken()`                                              | 自研组件读设计变量，如 token.colorPrimary、token.borderRadius                              | [theme-use-token.md](references/theme-use-token.md)                 |

## 数据录入 Data Entry

| 组件 / API                    | 用途摘要                                                                           | 文件                                                |
| ----------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------- |
| `AutoComplete`                | 输入联想用 v-model:value + :options，远程联想在 @search 里请求并回写 :options      | [auto-complete.md](references/auto-complete.md)     |
| `Cascader`                    | 级联选择 v-model:value 绑数组，:options 用 { value, label, children }              | [cascader.md](references/cascader.md)               |
| `Checkbox`                    | 单个布尔用 v-model:checked                                                         | [checkbox.md](references/checkbox.md)               |
| `ColorPicker`                 | v-model:value 颜色字符串，:showText 展示当前值                                     | [color-picker.md](references/color-picker.md)       |
| `DatePicker`                  | v-model:value + valueFormat 明确输出字符串，范围用 RangePicker                     | [date-picker.md](references/date-picker.md)         |
| `Form.ErrorList`              | 自定义表单项内部展示校验错误，传 errors 数组                                       | [form-error-list.md](references/form-error-list.md) |
| `Form.Item`                   | name 必须等于模型字段路径（嵌套写数组），rules 就近声明，has-feedback 增强校验反馈 | [form-item.md](references/form-item.md)             |
| `Form.List`                   | 动态增删字段用它，渲染函数里用 add()/remove()，字段 name 用数组路径                | [form-list.md](references/form-list.md)             |
| `Form`                        | 统一 :model + :rules，ref 取 FormInstance                                          | [form.md](references/form.md)                       |
| `InputNumber`                 | 数字输入 v-model:value + :min/:max/:precision，金额固定 2 位精度                   | [input-number.md](references/input-number.md)       |
| `Input`                       | 文本输入 v-model:value，配 allow-clear、:maxlength，回车搜索用 @pressEnter         | [input.md](references/input.md)                     |
| `Mentions`                    | @提及 用 v-model:value + :options，解析靠 prefix 自行截取                          | [mentions.md](references/mentions.md)               |
| `Radio`                       | 单选组用 Radio.Group + v-model:value，按钮样式用 optionType="button                | [radio.md](references/radio.md)                     |
| `Rate`                        | v-model:value 数字，只读展示加 disabled                                            | [rate.md](references/rate.md)                       |
| `Segmented`                   | 少量互斥视图切换用 v-model:value + :options                                        | [segmented.md](references/segmented.md)             |
| `Select`                      | v-model:value 绑值，mode="multiple" 时值为数组                                     | [select.md](references/select.md)                   |
| `Slider`                      | v-model:value 数字或数组（range），:min/:max/:step 必填                            | [slider.md](references/slider.md)                   |
| `Switch`                      | v-model:checked，业务值映射用 checkedValue/unCheckedValue                          | [switch.md](references/switch.md)                   |
| `Textarea` / `Input.TextArea` | v-model:value + :auto-size="{ minRows, maxRows }"，限长用 show-count + :maxlength  | [textarea.md](references/textarea.md)               |
| `TimePicker`                  | v-model:value + valueFormat（输出）与 format（展示）分开配置                       | [time-picker.md](references/time-picker.md)         |
| `Transfer`                    | v-model:targetKeys + :dataSource，每项必须有唯一 key                               | [transfer.md](references/transfer.md)               |
| `TreeSelect`                  | v-model:value + treeData，:treeCheckable 开启后值为数组                            | [tree-select.md](references/tree-select.md)         |
| `Upload`                      | :customRequest 接管上传，:beforeUpload 校验类型与大小，fileList 受控更新           | [upload.md](references/upload.md)                   |

## 数据展示 Data Display

| 组件 / API     | 用途摘要                                                                    | 文件                                          |
| -------------- | --------------------------------------------------------------------------- | --------------------------------------------- |
| `Avatar`       | 头像用 src，加载失败在 @error 回退到姓名首字母，shape/size 全局统一         | [avatar.md](references/avatar.md)             |
| `Badge`        | 角标用 :count，状态点用 status，showZero 控制 0 值展示                      | [badge.md](references/badge.md)               |
| `Calendar`     | 只读档期用 v-model:value + #dateCellRender 自定义单元内容                   | [calendar.md](references/calendar.md)         |
| `Card`         | 区块容器用 Card，标题用 title、右上操作放 extra                             | [card.md](references/card.md)                 |
| `Carousel`     | 轮播用 autoplay + :autoplaySpeed，容器必须给固定高度                        | [carousel.md](references/carousel.md)         |
| `Collapse`     | 折叠面板 v-model:activeKey，手风琴模式（accordion）下绑字符串               | [collapse.md](references/collapse.md)         |
| `Descriptions` | 详情字段展示用 :column + items（或 Descriptions.Item），长文本加 :span 跨列 | [descriptions.md](references/descriptions.md) |
| `Empty`        | 空态用 Empty，小区域用 image="simple                                        | [empty.md](references/empty.md)               |
| `Image`        | 图片用 src + 默认预览，:fallback 配兜底图                                   | [image.md](references/image.md)               |
| `List`         | 简单列表用 :dataSource + renderItem 或默认插槽，分页用内置 pagination       | [list.md](references/list.md)                 |
| `Popover`      | 富内容浮层用 content + #title，trigger/placement 显式声明                   | [popover.md](references/popover.md)           |
| `QRCode`       | 分享链接二维码用 value + :size，color 保持足够对比度                        | [qrcode.md](references/qrcode.md)             |
| `Statistic`    | 指标数值用 value + :precision，前后缀用 prefix/suffix 插槽                  | [statistic.md](references/statistic.md)       |
| `Table`        | :columns + :dataSource + row-key 必填                                       | [table.md](references/table.md)               |
| `Tag`          | 状态标签用 color 表达语义，closable 删除在 @close 里先改数据源再请求        | [tag.md](references/tag.md)                   |
| `Timeline`     | 操作日志用 items（或 Timeline.Item），倒序展示                              | [timeline.md](references/timeline.md)         |
| `Tooltip`      | 短提示用 title，方向用 placement                                            | [tooltip.md](references/tooltip.md)           |
| `Tour`         | 新手引导用 :steps + :open 受控，target 必须是已挂载元素                     | [tour.md](references/tour.md)                 |
| `Tree`         | treeData + :fieldNames 映射字段，勾选受控用 checkedKeys + @check            | [tree.md](references/tree.md)                 |

## 布局 Layout

| 组件 / API                               | 用途摘要                                                      | 文件                                            |
| ---------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------- |
| `Divider`                                | 区块分隔用默认水平线，行内分隔加 type="vertical               | [divider.md](references/divider.md)             |
| `Flex`                                   | 一维弹性布局用它，justify/align/gap/vertical 直接声明         | [flex.md](references/flex.md)                   |
| `Grid` / `Row/Col`                       | 24 栅格布局，:gutter 控制列间距，响应式用 :xs/:md/:lg 的 span | [grid.md](references/grid.md)                   |
| `Layout` / `Header/Sider/Content/Footer` | 后台骨架用它，Sider 显式给 :width 与 collapsible              | [layout.md](references/layout.md)               |
| `Space.Compact`                          | 输入框与按钮紧贴组合（搜索框 + 按钮）用它拼接                 | [space-compact.md](references/space-compact.md) |
| `Space`                                  | 行内元素间距统一用 Space 的 :size，窄屏换行加 wrap            | [space.md](references/space.md)                 |
| `Splitter`                               | 可拖拽分栏用它，每个面板设置最小尺寸防止拖到 0                | [splitter.md](references/splitter.md)           |
