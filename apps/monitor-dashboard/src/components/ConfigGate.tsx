import { Alert, Button, Form, Input, Typography } from 'antd'
import { QUERY_TOKEN_MIN_LENGTH } from '../constants'
import { useConfigGate } from '../hooks/use-config-gate'
import type { ConfigGateFormValues, ConfigGateProps } from '../types'

/**
 * 大屏只消费真实 monitor-api：
 * 必须提供 baseUrl 与查询令牌（MONITOR_QUERY_TOKEN），令牌只保存在内存中。
 */
export function ConfigGate({ initial, onSubmit, onCancel, compact = false }: ConfigGateProps) {
  const [form] = Form.useForm<ConfigGateFormValues>()
  const { initialValues, submit } = useConfigGate(initial, onSubmit)

  return (
    <div className={compact ? 'config-gate config-gate-compact' : 'config-gate'}>
      {compact ? null : (
        <>
          <Typography.Title level={3}>连接监控服务</Typography.Title>
          <Typography.Paragraph className="config-desc">
            大屏不提供演示数据，必须连接真实的 monitor-api。查询令牌与监控服务中的
            <code> MONITOR_QUERY_TOKEN </code>
            保持一致；令牌只保存在当前页面内存中，不写入 Web Storage。
          </Typography.Paragraph>
        </>
      )}
      <Alert
        type="info"
        showIcon
        message="运行前准备"
        description="启动 monitor-api 后，在 apps/monitor-dashboard/.env 中配置 VITE_MONITOR_API_BASE_URL 与 VITE_MONITOR_QUERY_TOKEN，或在此处临时填写。"
      />
      <Form<ConfigGateFormValues>
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={submit}
        className="config-form"
      >
        <Form.Item
          name="baseUrl"
          label="监控服务地址"
          rules={[{ required: true, message: '请填写 monitor-api 地址' }]}
        >
          <Input placeholder="http://127.0.0.1:4010" autoComplete="off" />
        </Form.Item>
        <Form.Item
          name="token"
          label="查询令牌（MONITOR_QUERY_TOKEN）"
          rules={[
            {
              required: true,
              min: QUERY_TOKEN_MIN_LENGTH,
              message: `令牌至少 ${QUERY_TOKEN_MIN_LENGTH} 个字符`,
            },
          ]}
        >
          <Input.Password
            placeholder={`至少 ${QUERY_TOKEN_MIN_LENGTH} 个字符的随机令牌`}
            autoComplete="off"
          />
        </Form.Item>
        <Form.Item name="app" label="应用名过滤（可选）">
          <Input placeholder="例如 3d-studio-web" autoComplete="off" />
        </Form.Item>
        <div className="config-actions">
          <Button type="primary" htmlType="submit">
            连接并加载
          </Button>
          {onCancel ? <Button onClick={onCancel}>取消</Button> : null}
        </div>
      </Form>
    </div>
  )
}
