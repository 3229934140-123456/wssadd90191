import { useEffect, useState } from 'react'
import { Row, Col, Card, Table, Button, Tag, Empty, Spin } from 'antd'
import { PlusOutlined, FileTextOutlined, CheckCircleTwoTone, ClockCircleTwoTone, SearchOutlined, WarningTwoTone, TeamOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import type { Review, ActionItem, StatsOverview } from '../types'
import { STATUS_MAP, ACTION_STATUS_MAP } from '../types'

declare global {
  interface Window {
    api: any
  }
}

function Dashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<StatsOverview | null>(null)
  const [recentReviews, setRecentReviews] = useState<Review[]>([])
  const [pendingActions, setPendingActions] = useState<ActionItem[]>([])

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      const [statsData, reviewsData, actionsData] = await Promise.all([
        window.api.statsOverview(),
        window.api.reviewList({}),
        window.api.actionList({})
      ])
      setStats(statsData)
      setRecentReviews((reviewsData as Review[]).slice(0, 5))
      setPendingActions((actionsData as ActionItem[]).filter(a => a.status !== 'completed').slice(0, 6))
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">工作台</h1>
          <div className="page-subtitle">监管处罚复盘知识库 · 数据概览</div>
        </div>
        <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate('/reviews')}>
          新建复盘档案
        </Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#1d39c4' }}>
            <div className="stat-card-value">{stats?.totalReviews || 0}</div>
            <div className="stat-card-label">
              <SearchOutlined style={{ color: '#1d39c4' }} /> 复盘档案总数
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#d46b08' }}>
            <div className="stat-card-value">{stats?.draftReviews || 0}</div>
            <div className="stat-card-label">
              <WarningTwoTone twoToneColor="#d46b08" /> 草稿/复盘中
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#389e0d' }}>
            <div className="stat-card-value">{stats?.closedReviews || 0}</div>
            <div className="stat-card-label">
              <CheckCircleTwoTone twoToneColor="#389e0d" /> 已结案复盘
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#cf1322' }}>
            <div className="stat-card-value">{stats?.pendingActions || 0}</div>
            <div className="stat-card-label">
              <ClockCircleTwoTone twoToneColor="#cf1322" /> 待改进事项
            </div>
          </div>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={14}>
          <Card
            title={<span style={{ fontWeight: 600 }}>最近复盘档案</span>}
            extra={<a onClick={() => navigate('/reviews')}>查看全部 →</a>}
            style={{ borderRadius: 6 }}
            styles={{ body: { padding: 0 } }}
          >
            {recentReviews.length === 0 ? (
              <Empty description="暂无复盘档案，点击右上角新建" style={{ padding: 40 }} />
            ) : (
              <Table
                dataSource={recentReviews}
                rowKey="id"
                pagination={false}
                showHeader={true}
                onRow={(record) => ({
                  onClick: () => navigate(`/reviews/${record.id}`),
                  style: { cursor: 'pointer' }
                })}
                columns={[
                  {
                    title: '案件名称',
                    dataIndex: 'case_name',
                    key: 'case_name',
                    render: (v: string) => (
                      <span style={{ fontWeight: 500 }}>{v}</span>
                    )
                  },
                  {
                    title: '案件编号',
                    dataIndex: 'case_number',
                    key: 'case_number',
                    width: 140
                  },
                  {
                    title: '处罚类型',
                    dataIndex: 'penalty_type',
                    key: 'penalty_type',
                    width: 110
                  },
                  {
                    title: '状态',
                    dataIndex: 'status',
                    key: 'status',
                    width: 90,
                    render: (v: string) => {
                      const s = STATUS_MAP[v]
                      return <Tag color={s.color}>{s.label}</Tag>
                    }
                  },
                  {
                    title: '创建时间',
                    dataIndex: 'created_at',
                    key: 'created_at',
                    width: 150,
                    render: (v: string) => dayjs(v).format('YYYY-MM-DD')
                  }
                ]}
              />
            )}
          </Card>
        </Col>
        <Col span={10}>
          <Card
            title={<span style={{ fontWeight: 600 }}>待处理改进事项</span>}
            extra={<a onClick={() => navigate('/actions')}>查看全部 →</a>}
            style={{ borderRadius: 6 }}
          >
            {pendingActions.length === 0 ? (
              <Empty description="暂无待处理事项" style={{ padding: 40 }} />
            ) : (
              <div>
                {pendingActions.map(action => {
                  const s = ACTION_STATUS_MAP[action.status]
                  return (
                    <div
                      key={action.id}
                      style={{
                        padding: '12px 0',
                        borderBottom: '1px solid #f0f0f0',
                        cursor: 'pointer'
                      }}
                      onClick={() => navigate('/actions')}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 500, fontSize: 13 }}>{action.title}</span>
                        <Tag color={s.color} style={{ margin: 0 }}>{s.label}</Tag>
                      </div>
                      <div style={{ display: 'flex', fontSize: 12, color: '#8c8c8c', gap: 16 }}>
                        {action.assignee_department && (
                          <span><TeamOutlined /> {action.assignee_department}</span>
                        )}
                        {action.review_name && (
                          <span><FileTextOutlined /> {action.review_name}</span>
                        )}
                        {action.due_date && (
                          <span>截止：{dayjs(action.due_date).format('MM-DD')}</span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
