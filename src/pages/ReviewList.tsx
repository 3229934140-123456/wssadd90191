import { useEffect, useState } from 'react'
import { Input, Button, Table, Tag, Modal, Space, Popconfirm, Select, message } from 'antd'
import { PlusOutlined, SearchOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import type { Review } from '../types'
import { STATUS_MAP, PENALTY_TYPES } from '../types'

declare global {
  interface Window {
    api: any
  }
}

function ReviewList() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<Review[]>([])
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string | undefined>()
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ case_number: '', case_name: '' })

  useEffect(() => {
    loadData()
  }, [keyword, statusFilter])

  async function loadData() {
    setLoading(true)
    try {
      const result = await window.api.reviewList({ keyword: keyword || undefined, status: statusFilter })
      setData(result as Review[])
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!createForm.case_name.trim()) {
      message.warning('请输入案件名称')
      return
    }
    if (!createForm.case_number.trim()) {
      message.warning('请输入案件编号')
      return
    }
    try {
      const id = await window.api.reviewCreate(createForm)
      message.success('新建成功')
      setCreateModalOpen(false)
      setCreateForm({ case_number: '', case_name: '' })
      navigate(`/reviews/${id}`)
    } catch (e: any) {
      message.error('新建失败：' + e.message)
    }
  }

  async function handleDelete(id: string) {
    try {
      await window.api.reviewDelete(id)
      message.success('删除成功')
      loadData()
    } catch (e: any) {
      message.error('删除失败：' + e.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">复盘档案</h1>
          <div className="page-subtitle">所有监管处罚案件的复盘记录，支持逐栏填写与追溯</div>
        </div>
        <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setCreateModalOpen(true)}>
          新建复盘档案
        </Button>
      </div>

      <div style={{ background: '#fff', padding: 16, borderRadius: 6, marginBottom: 16, display: 'flex', gap: 12 }}>
        <Input
          style={{ width: 280 }}
          placeholder="搜索案件名称或编号"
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
          options={Object.entries(STATUS_MAP).map(([value, s]) => ({ value, label: s.label }))}
        />
      </div>

      <div style={{ background: '#fff', borderRadius: 6, padding: 16 }}>
        <Table
          rowKey="id"
          dataSource={data}
          loading={loading}
          onRow={(record) => ({
            onDoubleClick: () => navigate(`/reviews/${record.id}`)
          })}
          columns={[
            {
              title: '案件名称',
              dataIndex: 'case_name',
              key: 'case_name',
              width: 240,
              render: (v: string, record: Review) => (
                <a onClick={() => navigate(`/reviews/${record.id}`)} style={{ fontWeight: 500 }}>{v}</a>
              )
            },
            { title: '案件编号', dataIndex: 'case_number', key: 'case_number', width: 160 },
            {
              title: '监管机关',
              dataIndex: 'regulatory_authority',
              key: 'regulatory_authority',
              width: 180,
              render: (v: string) => v || '-'
            },
            {
              title: '处罚类型',
              dataIndex: 'penalty_type',
              key: 'penalty_type',
              width: 140,
              render: (v: string) => v || '-'
            },
            {
              title: '状态',
              dataIndex: 'status',
              key: 'status',
              width: 100,
              render: (v: string) => {
                const s = STATUS_MAP[v]
                return <Tag color={s.color}>{s.label}</Tag>
              }
            },
            {
              title: '创建时间',
              dataIndex: 'created_at',
              key: 'created_at',
              width: 140,
              render: (v: string) => dayjs(v).format('YYYY-MM-DD')
            },
            {
              title: '操作',
              key: 'actions',
              width: 140,
              fixed: 'right',
              render: (_: any, record: Review) => (
                <Space size="small">
                  <Button type="link" size="small" icon={<EditOutlined />} onClick={() => navigate(`/reviews/${record.id}`)}>
                    查看
                  </Button>
                  <Popconfirm title="确定删除此档案？" onConfirm={() => handleDelete(record.id)}>
                    <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
                  </Popconfirm>
                </Space>
              )
            }
          ]}
        />
      </div>

      <Modal
        title="新建复盘档案"
        open={createModalOpen}
        onOk={handleCreate}
        onCancel={() => setCreateModalOpen(false)}
        okText="创建"
        cancelText="取消"
        maskClosable={false}
      >
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>案件编号 <span style={{ color: '#cf1322' }}>*</span></label>
          <Input
            placeholder="例如：市监罚字〔2024〕第XX号"
            value={createForm.case_number}
            onChange={(e) => setCreateForm({ ...createForm, case_number: e.target.value })}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>案件名称 <span style={{ color: '#cf1322' }}>*</span></label>
          <Input
            placeholder="例如：XX公司涉嫌虚假宣传行政处罚案"
            value={createForm.case_name}
            onChange={(e) => setCreateForm({ ...createForm, case_name: e.target.value })}
          />
        </div>
      </Modal>
    </div>
  )
}

export default ReviewList
