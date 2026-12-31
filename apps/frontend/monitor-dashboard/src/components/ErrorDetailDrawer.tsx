import { Descriptions, Drawer, Tag, Typography } from 'antd'
import { SOURCE_LABELS, STACK_PREVIEW_HEIGHT } from '@/constants'
import { useStackTokens } from '@/hooks/use-stack-tokens'
import type { ErrorDetailDrawerProps } from '@/types'
import { formatDateTime } from '@3d-studio/utils'

const { Paragraph } = Typography

/** 错误详情：展示报错信息与高亮堆栈，便于直接定位问题。 */
export function ErrorDetailDrawer({ row, open, onClose }: ErrorDetailDrawerProps) {
  const tokens = useStackTokens(row?.stack)

  return (
    <Drawer width={720} open={open} onClose={onClose} title="错误详情" destroyOnClose>
      {row ? (
        <>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="时间">{formatDateTime(row.timestamp)}</Descriptions.Item>
            <Descriptions.Item label="来源">
              <Tag color={row.source === 'backend' ? 'blue' : 'geekblue'}>
                {SOURCE_LABELS[row.source]}
              </Tag>
              <Tag color={row.category === '资源异常' ? 'gold' : 'red'}>{row.category}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="错误名">{row.name}</Descriptions.Item>
            <Descriptions.Item label="错误信息">
              <Paragraph className="cell-strong" copyable>
                {row.message}
              </Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="页面">{row.page}</Descriptions.Item>
            {row.url ? (
              <Descriptions.Item label="页面地址">
                <Paragraph copyable ellipsis={{ rows: 2 }}>
                  {row.url}
                </Paragraph>
              </Descriptions.Item>
            ) : null}
            <Descriptions.Item label="链路">{row.traceId ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="应用">
              {row.app}
              {row.appId === '-' ? null : `（${row.appId}）`}
            </Descriptions.Item>
          </Descriptions>

          <div className="stack-block" style={{ maxHeight: STACK_PREVIEW_HEIGHT }}>
            {tokens.length > 0 ? (
              <pre className="stack-code">
                {tokens.map((token, index) => (
                  <span key={index} className={`stack-token stack-token--${token.tone}`}>
                    {token.text}
                  </span>
                ))}
              </pre>
            ) : (
              <p className="stack-empty">该错误没有上报堆栈信息</p>
            )}
          </div>
        </>
      ) : null}
    </Drawer>
  )
}
