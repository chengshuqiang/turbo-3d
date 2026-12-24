# Element Plus 目录

> 选型索引：先在本文件确认「用哪个」，再打开 `references/<file>.md` 看该条目的完整规范。
> 何时使用、通用规范、代码模板与自检清单见 [SKILL.md](SKILL.md)；本文件只负责"用哪个"，具体写法见对应 reference。

## 导航

| 组件 / API                      | 用途摘要                                                                            | 文件                                            |
| ------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------- |
| `Affix`                         | 需要吸顶的工具栏用 Affix，:offset 与页头高度保持一致                                | [affix.md](references/affix.md)                 |
| `Anchor` / `AnchorLink`         | 长文档目录用 Anchor + AnchorLink，href="#id" 必须与目标 id 一致，:offset 对齐固定头 | [anchor.md](references/anchor.md)               |
| `Backtop`                       | 长页面回到顶部，:visibility-height 控制出现阈值                                     | [backtop.md](references/backtop.md)             |
| `Breadcrumb` / `BreadcrumbItem` | 面包屑用 :separator 统一分隔符                                                      | [breadcrumb.md](references/breadcrumb.md)       |
| `DropdownMenu` / `DropdownItem` | 菜单写在 DropdownMenu 内                                                            | [dropdown-menu.md](references/dropdown-menu.md) |
| `Dropdown`                      | 更多操作菜单用 Dropdown，通过 #dropdown 嵌入菜单，trigger 显式声明                  | [dropdown.md](references/dropdown.md)           |
| `MenuItem` / `MenuItemGroup`    | index 必须全局唯一（推荐直接用路由 path），菜单项过多时用 MenuItemGroup 分组        | [menu-item.md](references/menu-item.md)         |
| `Menu`                          | 主导航用 Menu，:default-active 绑当前路由 path                                      | [menu.md](references/menu.md)                   |
| `PageHeader`                    | 详情页头部用 PageHeader，@back 显式 router.push 回列表，content 插槽放描述          | [page-header.md](references/page-header.md)     |
| `Steps` / `Step`                | 流程进度用 Steps + Step，:active 从 0 开始计数，Step 状态由父级推导                 | [steps.md](references/steps.md)                 |
| `SubMenu`                       | 二级以上菜单用它，index 唯一，popper-class 控制浮层样式                             | [sub-menu.md](references/sub-menu.md)           |
| `Tabs` / `TabPane`              | 页内多视图用 Tabs + TabPane，v-model 绑 name，切换需刷新时监听 @tab-change          | [tabs.md](references/tabs.md)                   |

## 反馈

| 组件 / API     | 用途摘要                                                                                     | 文件                                          |
| -------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `Alert`        | 页面级提示用 Alert，type 表达语义，closable + @close 记住关闭状态                            | [alert.md](references/alert.md)               |
| `Dialog`       | 弹窗用 v-model 控制显隐，:close-on-click-modal="false" 防误关，destroy-on-close 保证表单重置 | [dialog.md](references/dialog.md)             |
| `Drawer`       | 侧滑表单用 Drawer，size 按内容宽度定，direction 显式指定                                     | [drawer.md](references/drawer.md)             |
| `Loading`      | 局部加载用 v-loading，全屏加载用 ElLoading.service() 并在 finally 中 close()                 | [loading.md](references/loading.md)           |
| `MessageBox`   | 需要确认时 ElMessageBox.confirm(msg, title, { type: 'warning' })，返回 'confirm              | [message-box.md](references/message-box.md)   |
| `Message`      | 轻量反馈用 ElMessage.success/error/warning，一次操作只提示一条                               | [message.md](references/message.md)           |
| `Notification` | 需要更多信息的异步结果用 Notification({ title, message, type })，:duration 控制停留          | [notification.md](references/notification.md) |
| `Popconfirm`   | 行内二次确认用 Popconfirm，@confirm 里执行删除，confirm-button-type="danger                  | [popconfirm.md](references/popconfirm.md)     |
| `Popover`      | 富内容浮层用 Popover，#reference + 默认插槽，trigger/placement 显式声明                      | [popover.md](references/popover.md)           |
| `Result`       | 结果页用 Result（status/title/sub-title），底部放操作按钮                                    | [result.md](references/result.md)             |
| `Tooltip`      | 短文本提示用 Tooltip，content 或 #content 插槽，方向用 placement 指定                        | [tooltip.md](references/tooltip.md)           |

## 表单（Form）

| 组件 / API                   | 用途摘要                                                                             | 文件                                                |
| ---------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `Autocomplete`               | 远程联想用 :fetch-suggestions（返回 { value } 数组），请求必须防抖并回填 :loading    | [autocomplete.md](references/autocomplete.md)       |
| `CascaderPanel`              | 只要面板、浮层自己控制时用，v-model 语义同 Cascader，但没有输入框与清空按钮          | [cascader-panel.md](references/cascader-panel.md)   |
| `Cascader`                   | 级联 v-model 绑数组，:props="{ checkStrictly }" 控制能否选父级                       | [cascader.md](references/cascader.md)               |
| `CheckTag`                   | 可选标签：选中值放数组，@change 收到的是切换后的新值，只做增删不要再取反             | [check-tag.md](references/check-tag.md)             |
| `CheckboxButton`             | 按钮样式的多选（筛选条、标签组）用它，必须放在 CheckboxGroup 内才参与组值            | [checkbox-button.md](references/checkbox-button.md) |
| `Checkbox` / `CheckboxGroup` | 单个布尔用 v-model                                                                   | [checkbox.md](references/checkbox.md)               |
| `ColorPicker`                | v-model 颜色字符串，需要透明度时开 show-alpha，并统一存储格式（如 #RRGGBB）          | [color-picker.md](references/color-picker.md)       |
| `DatePicker` / `TimePicker`  | v-model + value-format 明确输出字符串，范围分别用 type="daterange" 与 is-range       | [date-picker.md](references/date-picker.md)         |
| `Form` / `FormItem`          | 统一 :model + :rules，ref 取 FormInstance                                            | [form.md](references/form.md)                       |
| `InputNumber`                | 数字统配 :min/:max/:precision，金额固定 :precision="2"，并处理 null 空值             | [input-number.md](references/input-number.md)       |
| `InputTag`                   | 多值标签输入 v-model 绑字符串数组，配 :max 限制                                      | [input-tag.md](references/input-tag.md)             |
| `Input`                      | 文本输入 v-model，配 clearable、maxlength + show-word-limit                          | [input.md](references/input.md)                     |
| `Mention`                    | @提及 输入用 Mention + :options，值仍是普通字符串，解析时按 prefix 自行截取          | [mention.md](references/mention.md)                 |
| `RadioButton`                | 2~4 个互斥选项用按钮样式，必须放在 RadioGroup 内                                     | [radio-button.md](references/radio-button.md)       |
| `Radio` / `RadioGroup`       | 单选值写在子项 value（旧版本为 label），项目内统一一种写法                           | [radio.md](references/radio.md)                     |
| `Rate`                       | v-model 数字，allow-half 与 :max 要一起配置                                          | [rate.md](references/rate.md)                       |
| `SelectV2`                   | 选项 >1000 时用 el-select-v2，必须传 :options 与 props（label/value 映射）           | [select-v2.md](references/select-v2.md)             |
| `Select`                     | v-model 绑值，multiple 时值为数组                                                    | [select.md](references/select.md)                   |
| `Slider`                     | v-model 数字或数组（range），:min/:max/:step 必填，show-input 提升可调性             | [slider.md](references/slider.md)                   |
| `Switch`                     | v-model 布尔值，业务值映射用 active-value/inactive-value                             | [switch.md](references/switch.md)                   |
| `TimeSelect`                 | 只能在固定时间点中选择（如 08:00~20:00 每 30 分钟）时用，配 start/end/step           | [time-select.md](references/time-select.md)         |
| `Transfer`                   | 穿梭框 v-model 绑目标侧 key 数组，:data 每项必须是 { key, label, disabled } 扁平结构 | [transfer.md](references/transfer.md)               |
| `Upload`                     | :http-request 接管上传，:before-upload 校验类型与大小                                | [upload.md](references/upload.md)                   |

## 数据展示

| 组件 / API                          | 用途摘要                                                                                    | 文件                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `Avatar`                            | 头像用 :src，加载失败在 @error 里回退到 :icon 或姓名首字母                                  | [avatar.md](references/avatar.md)             |
| `Badge`                             | 数量角标用 :value，小红点用 is-dot，与图标组合时用 :offset 微调位置                         | [badge.md](references/badge.md)               |
| `Calendar`                          | 只读档期/数据日历：v-model 绑当前日期，用 #date-cell 自定义单元格内容                       | [calendar.md](references/calendar.md)         |
| `Card`                              | 区块容器用 Card，header 插槽放标题与操作，后台统一 shadow="never                            | [card.md](references/card.md)                 |
| `Carousel` / `CarouselItem`         | 轮播配 CarouselItem，必须设 height                                                          | [carousel.md](references/carousel.md)         |
| `Collapse` / `CollapseItem`         | 折叠面板 v-model 绑激活项数组，手风琴模式（accordion）下绑字符串                            | [collapse.md](references/collapse.md)         |
| `Descriptions` / `DescriptionsItem` | 详情字段展示，:column 控制每行列数，内部 item 用 label + 默认插槽，长文本用 span 跨列       | [descriptions.md](references/descriptions.md) |
| `Empty`                             | 列表/表格空态用 Empty（表格走 #empty 插槽），description 写可行动文案                       | [empty.md](references/empty.md)               |
| `Image`                             | 图片用 Image + :preview-src-list 支持预览，fit="cover" 统一裁切，长列表加 lazy              | [image.md](references/image.md)               |
| `ImageViewer`                       | 独立大图预览：传 url-list + initial-index，内嵌表格/弹窗时加 teleported，@close 复位显隐    | [image-viewer.md](references/image-viewer.md) |
| `Pagination`                        | 受控 v-model:current-page、v-model:page-size + :total，请求统一放 @change                   | [pagination.md](references/pagination.md)     |
| `Progress`                          | 进度用 :percentage（0~100 数字）+ :status 表达成功/异常，stroke-width 统一样式              | [progress.md](references/progress.md)         |
| `Scrollbar`                         | 需要统一滚动条样式的区域用 Scrollbar，容器必须给固定高度                                    | [scrollbar.md](references/scrollbar.md)       |
| `Segmented`                         | 少量互斥视图切换用 Segmented，v-model 绑当前值 + :options                                   | [segmented.md](references/segmented.md)       |
| `Skeleton` / `SkeletonItem`         | 首屏骨架用 Skeleton + SkeletonItem，:rows 与真实行数接近，variant 选 text/image/circle      | [skeleton.md](references/skeleton.md)         |
| `Statistic`                         | 指标卡用 :value + :precision，前后缀用 prefix/suffix 插槽                                   | [statistic.md](references/statistic.md)       |
| `TableV2`                           | 行数 >1000 或需固定列宽行高时用，显式传 :columns、:data、:width/:height，定位用 scrollToRow | [table-v2.md](references/table-v2.md)         |
| `Table`                             | 主表格：row-key 必填，列给 min-width，操作列 fixed="right                                   | [table.md](references/table.md)               |
| `Tag`                               | 状态标记用 type 表达语义，closable 删除在 @close 里先改数据源再发请求                       | [tag.md](references/tag.md)                   |
| `Timeline` / `TimelineItem`         | 操作日志用 Timeline，按时间倒序渲染，timestamp + type 表达状态                              | [timeline.md](references/timeline.md)         |
| `Tour`                              | 新手引导用步骤数组 + 当前索引，target 必须是已挂载的 DOM 元素                               | [tour.md](references/tour.md)                 |
| `TreeSelect`                        | 下拉树选择：v-model 绑选中值，check-strictly 决定能否选父节点，数据规则同 Tree              | [tree-select.md](references/tree-select.md)   |
| `TreeV2`                            | 上万节点用 TreeV2，:data 需扁平化 + :props 指定字段映射，容器必须给固定高度                 | [tree-v2.md](references/tree-v2.md)           |
| `Tree`                              | 树数据 :data + node-key 必填                                                                | [tree.md](references/tree.md)                 |
| `Watermark`                         | 敏感页面水印用 content + font 配置，包裹整块内容区                                          | [watermark.md](references/watermark.md)       |

## 基础 / 布局 / 配置

| 组件 / API                                      | 用途摘要                                                                              | 文件                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `ButtonGroup`                                   | 只用于 2~3 个强关联的紧凑操作（视图切换、批量动作），组内 size、type 保持一致         | [button-group.md](references/button-group.md)               |
| `Button`                                        | 主操作用 type="primary"，危险操作用 type="danger                                      | [button.md](references/button.md)                           |
| `CollapseTransition`                            | 自定义展开/收起动画用它，内部只包一个根节点且用 v-show 保留状态                       | [collapse-transition.md](references/collapse-transition.md) |
| `ConfigProvider`                                | 根节点包一层，统一 locale/size/zIndex/namespace                                       | [config-provider.md](references/config-provider.md)         |
| `Divider`                                       | 区块分隔用默认水平线，content-position 仅在带标题文案的分组中使用                     | [divider.md](references/divider.md)                         |
| `Icon`                                          | 用 <el-icon><Search /></el-icon> 包裹 @element-plus/icons-vue 图标，尺寸用 :size 控制 | [icon.md](references/icon.md)                               |
| `Layout` / `Container/Header/Aside/Main/Footer` | 后台骨架用 Container 组合 Aside/Header/Main，滚动条必须挂在 Main 上                   | [layout.md](references/layout.md)                           |
| `Link`                                          | 站内/站外跳转用 href + target，危险链接加 type="danger                                | [link.md](references/link.md)                               |
| `Row` / `Col`                                   | 24 等分栅格：同列 span 之和不超过 24，gutter 用数字绑定，响应式写 xs/sm/md/lg/xl      | [row.md](references/row.md)                                 |
| `Space`                                         | 行内元素间距统一用 Space 的 :size，窄屏换行加 wrap，纵向排列用 direction="vertical    | [space.md](references/space.md)                             |
| `Splitter`                                      | 2.9+ 可拖拽分栏用它，每个面板必须设置最小宽/高，防止拖拽到 0 后无法恢复               | [splitter.md](references/splitter.md)                       |
| `Text`                                          | 只做文本排版（type/size/tag），长文本省略用 truncated 并配 Tooltip 展示全文           | [text.md](references/text.md)                               |

## 指令与服务式 API

| 组件 / API          | 用途摘要                                                                          | 文件                                                      |
| ------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `ElLoading.service` | const s = ElLoading.service({ target, text })，在 finally 中 s.close()            | [el-loading-service.md](references/el-loading-service.md) |
| `ElMessageBox`      | await ElMessageBox.confirm(msg, title, { type: 'warning' })，返回值为 'confirm    | [el-message-box.md](references/el-message-box.md)         |
| `ElMessage`         | ElMessage.success('已保存')                                                       | [el-message.md](references/el-message.md)                 |
| `ElNotification`    | ElNotification({ title, message, type, duration }) 用于异步任务完成等非打断式通知 | [el-notification.md](references/el-notification.md)       |
| `v-infinite-scroll` | 触底加载绑定加载函数 + :infinite-scroll-distance，容器必须有固定高度与 overflow   | [v-infinite-scroll.md](references/v-infinite-scroll.md)   |
| `v-loading`         | 绑布尔值控制遮罩，文案用 element-loading-text，需要锁滚动时加 .lock 修饰符        | [v-loading.md](references/v-loading.md)                   |

## 组件实例方法

| 组件 / API         | 用途摘要                                                                                          | 文件                                      |
| ------------------ | ------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `Form`             | 表单实例方法：validate 返回 Promise，validateField 局部校验，resetFields 重置已绑 prop 字段       | [form-1.md](references/form-1.md)         |
| `Select` / `Input` | 弹窗打开后 focus() 聚焦输入，blur() 可触发校验，Select 可读 selectedLabel 展示文案                | [select-1.md](references/select-1.md)     |
| `Table`            | 勾选类操作前后配对使用：取选中 getSelectionRows()，刷新前 clearSelection()，列宽异常调 doLayout() | [table-1.md](references/table-1.md)       |
| `TableV2`          | 大数据表定位用 scrollToRow(index) 或 setScrollPosition({ scrollTop })                             | [table-v2-1.md](references/table-v2-1.md) |
| `Tree`             | 搜索用 filter(keyword)（需配 filter-node-method），回填用 setCheckedKeys(keys)                    | [tree-1.md](references/tree-1.md)         |
| `Upload`           | 手动上传：:auto-upload="false" → ref.submit()                                                     | [upload-1.md](references/upload-1.md)     |

## 组合式工具（内部导出，谨慎使用）

| 组件 / API                   | 用途摘要                                                                     | 文件                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `useFormItem`                | 只在自研表单控件内读取所在 FormItem 的 size/status，保持与内置控件一致的视觉 | [use-form-item.md](references/use-form-item.md)                                 |
| `useGlobalComponentSettings` | 自研组件需要同时拿到 locale、size、zIndex 时用它一次取全                     | [use-global-component-settings.md](references/use-global-component-settings.md) |
| `useLocale`                  | 自研组件需要跟随 ConfigProvider 语言时用，返回 t 与 lang                     | [use-locale.md](references/use-locale.md)                                       |
| `useNamespace`               | 自研组件生成 BEM 类名与 CSS 变量前缀时用，保证与库内命名空间一致             | [use-namespace.md](references/use-namespace.md)                                 |
| `useSize`                    | 自研组件继承全局组件尺寸时用，返回响应式 size                                | [use-size.md](references/use-size.md)                                           |
| `useZIndex`                  | 自研浮层需要与 EP 弹层保持层级递增时用，nextZIndex() 取下一个值              | [use-zindex.md](references/use-zindex.md)                                       |
