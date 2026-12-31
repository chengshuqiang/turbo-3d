import { Alert, Button, Form, Input, Typography } from 'antd'
import type { AuthCredentials } from '@3d-studio/shared'
import {
  LOGIN_EMAIL_INVALID,
  LOGIN_EMAIL_LABEL,
  LOGIN_EMAIL_PLACEHOLDER,
  LOGIN_EMAIL_REQUIRED,
  LOGIN_PASSWORD_LABEL,
  LOGIN_PASSWORD_PLACEHOLDER,
  LOGIN_PASSWORD_REQUIRED,
  LOGIN_REGISTER_HINT,
  LOGIN_SUBMIT_LABEL,
  LOGIN_SUBTITLE,
  LOGIN_TITLE,
} from '@/constants'
import type { LoginPanelProps } from '@/types'

/** 登录面板：只负责展示与表单校验，登录请求由 use-auth 承担。 */
export function LoginPanel({ onSubmit, isSubmitting, errorMessage }: LoginPanelProps) {
  return (
    <div className="gate">
      <div className="config-gate login-panel">
        <Typography.Title level={3}>{LOGIN_TITLE}</Typography.Title>
        <Typography.Paragraph className="config-desc">{LOGIN_SUBTITLE}</Typography.Paragraph>
        {errorMessage ? <Alert type="error" showIcon message={errorMessage} /> : null}
        <Form<AuthCredentials>
          layout="vertical"
          className="config-form"
          requiredMark={false}
          onFinish={onSubmit}
        >
          <Form.Item
            name="email"
            label={LOGIN_EMAIL_LABEL}
            rules={[
              { required: true, message: LOGIN_EMAIL_REQUIRED },
              { type: 'email', message: LOGIN_EMAIL_INVALID },
            ]}
          >
            <Input placeholder={LOGIN_EMAIL_PLACEHOLDER} autoComplete="username" />
          </Form.Item>
          <Form.Item
            name="password"
            label={LOGIN_PASSWORD_LABEL}
            rules={[{ required: true, message: LOGIN_PASSWORD_REQUIRED }]}
          >
            <Input.Password
              placeholder={LOGIN_PASSWORD_PLACEHOLDER}
              autoComplete="current-password"
            />
          </Form.Item>
          <div className="config-actions">
            <Button type="primary" htmlType="submit" loading={isSubmitting}>
              {LOGIN_SUBMIT_LABEL}
            </Button>
          </div>
        </Form>
        <Typography.Text type="secondary">{LOGIN_REGISTER_HINT}</Typography.Text>
      </div>
    </div>
  )
}
