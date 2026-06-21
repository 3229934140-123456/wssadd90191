import { useEffect, useState } from 'react'
import { Input, Button, Table, Tag, Modal, Form, Select, DatePicker, Space, Popconfirm, message, Row, Col } from 'antd'
import { PlusOutlined, SearchOutlined, DeleteOutlined, EditOutlined, CheckCircleTwoTone, ClockCircleTwoTone } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { ActionItem } from '../types'
import { DEPARTMENTS, ACTION_STATUS_MAP, PRIORITY_MAP } from '../types'

declare global {
  interface Window {
    api: any
  }
}

function ActionList() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<ActionItem[]>([])
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string | undefined>()
  const [deptFilter, setDeptFilter] = useState<string | undefined>()
  const [modalOpen, setModalOpen] = useState<{ open: boolean; record?: ActionItem }>({ open: false })

  useEffect(() => {
    loadData()
  }, [keyword, statusFilter, deptFilter])

  async function loadData() {
    setLoading(true)
    try {
      let result = await window.api.actionList({ status: statusFilter, department: deptFilter })
      result = result as ActionItem[]
      if (keyword) {
        const kw = keyword.toLowerCase()
        result = result.filter((a: ActionItem) =>
          a.title.toLowerCase().includes(kw) ||
          (a.description && a.description.toLowerCase().includes(kw))
        )
      }
      setData(result)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(values: any) {
    try {
      const data = {
        ...values,
        due_date: values.due_date ? values.due_date.format('YYYY-MM-DD') : null
      }
      if (modalOpen.record) {
        await window.api.actionUpdate(modalOpen.record.id, data)
        message.success('更新成功')
      } else {
        await window.api.actionCreate(data)
        message.success('创建成功')
      }
      setModalOpen({ open: false })
      loadData()
    } catch (e: any) {
      message.error('操作失败：' + e.message)
    }
  }

  async function handleDelete(item: ActionItem) {
    try {
      await window.api.actionDelete(item.id)
      message.success('删除成功')
      loadData()
    } catch (e: any) {
      message.error('删除失败：' + e.message)
    }
  }

  async function handleStatusChange(item: ActionItem, status: string) {
    try {
      await window.api.actionUpdate(item.id, { ...item, status })
      message.success('状态已更新')
      loadData()
    } catch (e: any) {
      message.error('更新失败：' + e.message)
    }
  }

  const pendingCount = data.filter(d => d.status === 'pending' || d.status === 'in_progress').length
  const completedCount = data.filter(d => d.status === 'completed').length

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">改进事项跟踪</h1>
          <div className="page-subtitle">复盘结论转化为具体行动项，跨部门追踪落实，推动制度修订</div>
        </div>
        <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setModalOpen({ open: true })}>
          新建改进事项
        </Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#1d39c4' }}>
            <div className="stat-card-value">{data.length}</div>
            <div className="stat-card-label">事项总数</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#cf1322' }}>
            <div className="stat-card-value">{pendingCount}</div>
            <div className="stat-card-label">
              <ClockCircleTwoTone twoToneColor="#cf1322" /> 待处理 / 进行中
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#389e0d' }}>
            <div className="stat-card-value">{completedCount}</div>
            <div className="stat-card-label">
              <CheckCircleTwoTone twoToneColor="#389e0d" /> 已完成
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card" style={{ borderLeftColor: '#8c8c8c' }}>
            <div className="stat-card-value">
              {data.length > 0 ? Math.round((completedCount / data.length) * 100) : 0}%
            </div>
            <div className="stat-card-label">完成率</div>
          </div>
        </Col>
      </Row>

      <div style={{ background: '#fff', padding: 16, borderRadius: 6, marginBottom: 16, display: 'flex', gap: 12 }}>
        <Input
          style={{ width: 280 }}
          placeholder="搜索事项标题或描述"
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          allowClear
        />
        <Select
          style={{ width: 160 }}
          placeholder="筛选状态"
          allowClear
          value={statusFilter}
          onChange={setStatusFilter}
          options={Object.entries(ACTION_STATUS_MAP).map(([value, s]) => ({ value, label: s.label }))}
        />
        <Select
          style={{ width: 160 }}
          placeholder="筛选部门"
          allowClear
          value={deptFilter}
          onChange={setDeptFilter}
          options={DEPARTMENTS.map(d => ({ value: d, label: d }))}
        />
      </div>

      <div style={{ background: '#fff', borderRadius: 6, padding: 16 }}>
        <Table
          rowKey="id"
          dataSource={data}
          loading={loading}
          columns={[
            {
              title: '事项',
              dataIndex: 'title',
              key: 'title',
              width: 260,
              render: (v: string, record: ActionItem) => (
                <div>
                  <div style={{ fontWeight: 500 }}>{v}</div>
                  {record.review_name && (
                    <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
                      来源：{record.review_name}
                    </div>
                  )}
                </div>
              )
            },
            {
              title: '描述',
              dataIndex: 'description',
              key: 'description',
              render: (v: string) => v || '-'
            },
            {
              title: '负责部门',
              dataIndex: 'assignee_department',
              key: 'assignee_department',
              width: 130,
              render: (v: string, record: ActionItem) => (
                <div>
                  <div>{v || '-'}</div>
                  {record.assignee_person && (
                    <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.assignee_person}</div>
                  )}
                </div>
              )
            },
            {
              title: '优先级',
              dataIndex: 'priority',
              key: 'priority',
              width: 80,
              render: (v: string) => {
                const p = PRIORITY_MAP[v]
                return <Tag color={p.color}>{p.label}</Tag>
              }
            },
            {
              title: '状态',
              dataIndex: 'status',
              key: 'status',
              width: 130,
              render: (v: string, record: ActionItem) => {
                const s = ACTION_STATUS_MAP[v]
                return (
                  <Select
                    size="small"
                    value={v}
                    style={{ width: 100 }}
                    onChange={(val) => handleStatusChange(record, val)}
                    options={Object.entries(ACTION_STATUS_MAP).map(([val, s]) => ({ value: val, label: s.label }))}
                  />
                )
              }
            },
            {
              title: '截止日期',
              dataIndex: 'due_date',
              key: 'due_date',
              width: 110,
              render: (v: string) => {
                if (!v) return '-'
                const isOverdue = dayjs(v).isBefore(dayjs(), 'day')
                return (
                  <span style={{ color: isOverdue ? '#cf1322' : undefined, fontWeight: isOverdue ? 500 : undefined }}>
                    {dayjs(v).format('YYYY-MM-DD')}
                    {isOverdue && ' · 已逾期'}
                  </span>
                )
              }
            },
            {
              title: '创建时间',
              dataIndex: 'created_at',
              key: 'created_at',
              width: 110,
              render: (v: string) => dayjs(v).format('YYYY-MM-DD')
            },
            {
              title: '操作',
              key: 'actions',
              width: 120,
              fixed: 'right',
              render: (_: any, record: ActionItem) => (
                <Space size="small">
                  <Button type="link" size="small" icon={<EditOutlined />} onClick={() => setModalOpen({ open: true, record })}>
                    编辑
                  </Button>
                  <Popconfirm title="确定删除此事项？" onConfirm={() => handleDelete(record)}>
                    <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
                  </Popconfirm>
                </Space>
              )
            }
          ]}
        />
      </div>

      <Modal
        title={modalOpen.record ? '编辑改进事项' : '新建改进事项'}
        open={modalOpen.open}
        onCancel={() => setModalOpen({ open: false })}
        footer={null}
        maskClosable={false}
        width={560}
      >
        <Form layout="vertical" onFinish={handleSubmit} initialValues={{
          title: modalOpen.record?.title,
          description: modalOpen.record?.description,
          assignee_department: modalOpen.record?.assignee_department,
          assignee_person: modalOpen.record?.assignee_person,
          priority: modalOpen.record?.priority || 'medium',
          status: modalOpen.record?.status || 'pending',
          due_date: modalOpen.record?.due_date ? dayjs(modalOpen.record.due_date) : undefined
        }}>
          <Form.Item label="事项标题" name="title" rules={[{ required: true }]}>
            <Input placeholder="如：修订合同审查流程，增加数据合规检查环节" />
          </Form.Item>
          <Form.Item label="详细描述" name="description">
            <Input.TextArea rows={3} placeholder="具体整改要求、预期成果、验收标准..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="负责部门" name="assignee_department">
                <Select options={DEPARTMENTS.map(d => ({ value: d, label: d }))} placeholder="请选择" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="负责人" name="assignee_person">
                <Input placeholder="姓名或岗位" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item label="优先级" name="priority">
                <Select options={Object.entries(PRIORITY_MAP).map(([v, p]) => ({ value: v, label: p.label }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="状态" name="status">
                <Select options={Object.entries(ACTION_STATUS_MAP).map(([v, s]) => ({ value: v, label: s.label }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="截止日期" name="due_date">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setModalOpen({ open: false })}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ActionList
