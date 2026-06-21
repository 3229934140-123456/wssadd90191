import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Button, Input, Select, InputNumber, DatePicker, Tag, Modal, Form, Table,
  Space, message, Popconfirm, Upload, Tooltip, Tabs, Row, Col, Divider, Timeline, Card
} from 'antd'
import {
  ArrowLeftOutlined, SaveOutlined, FileAddOutlined, PaperClipOutlined,
  DeleteOutlined, PlusOutlined, EyeOutlined, TeamOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import type {
  Review, TimelineEvent, Attachment, ResponsibilityLink, ActionItem
} from '../types'
import {
  EVENT_TYPES, PENALTY_TYPES, DEPARTMENTS, STATUS_MAP,
  ACTION_STATUS_MAP, PRIORITY_MAP, RESPONSIBILITY_LEVEL_MAP, ATTACHMENT_CATEGORIES
} from '../types'

const { TextArea } = Input
const { RangePicker } = DatePicker

declare global {
  interface Window {
    api: any
  }
}

function ReviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [review, setReview] = useState<Review | null>(null)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [responsibilities, setResponsibilities] = useState<ResponsibilityLink[]>([])
  const [actions, setActions] = useState<ActionItem[]>([])
  const [editMode, setEditMode] = useState(true)
  const [timelineModal, setTimelineModal] = useState<{ open: boolean; record?: TimelineEvent }>({ open: false })
  const [respModal, setRespModal] = useState<{ open: boolean; record?: ResponsibilityLink }>({ open: false })
  const [actionModal, setActionModal] = useState<{ open: boolean; record?: ActionItem }>({ open: false })
  const [attachCategory, setAttachCategory] = useState('其他')

  useEffect(() => {
    if (id) loadData()
  }, [id])

  async function loadData() {
    setLoading(true)
    try {
      const result = await window.api.reviewGet(id)
      if (!result) {
        message.error('档案不存在')
        navigate('/reviews')
        return
      }
      setReview(result.review)
      setTimeline(result.timeline)
      setAttachments(result.attachments)
      setResponsibilities(result.responsibilities)
      setActions(result.actions)
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveBasic(values: any) {
    if (!id || !review) return
    try {
      await window.api.reviewUpdate(id, { ...review, ...values })
      message.success('保存成功')
      loadData()
    } catch (e: any) {
      message.error('保存失败：' + e.message)
    }
  }

  async function handleSaveTemplate() {
    if (!id || !review) return
    try {
      await window.api.reviewUpdate(id, review)
      message.success('模板内容已保存')
    } catch (e: any) {
      message.error('保存失败：' + e.message)
    }
  }

  async function handleTimelineSubmit(values: any) {
    if (!id) return
    try {
      if (timelineModal.record) {
        await window.api.timelineUpdate(timelineModal.record.id, {
          ...values,
          event_date: values.event_date.format('YYYY-MM-DD')
        })
        message.success('更新成功')
      } else {
        await window.api.timelineCreate(id, {
          ...values,
          event_date: values.event_date.format('YYYY-MM-DD')
        })
        message.success('新建成功')
      }
      setTimelineModal({ open: false })
      loadData()
    } catch (e: any) {
      message.error('操作失败：' + e.message)
    }
  }

  async function handleTimelineDelete(item: TimelineEvent) {
    try {
      await window.api.timelineDelete(item.id)
      message.success('删除成功')
      loadData()
    } catch (e: any) {
      message.error('删除失败：' + e.message)
    }
  }

  async function handleRespSubmit(values: any) {
    if (!id) return
    try {
      if (respModal.record) {
        await window.api.responsibilityUpdate(respModal.record.id, values)
        message.success('更新成功')
      } else {
        await window.api.responsibilityCreate(id, values)
        message.success('新建成功')
      }
      setRespModal({ open: false })
      loadData()
    } catch (e: any) {
      message.error('操作失败：' + e.message)
    }
  }

  async function handleRespDelete(item: ResponsibilityLink) {
    try {
      await window.api.responsibilityDelete(item.id)
      message.success('删除成功')
      loadData()
    } catch (e: any) {
      message.error('删除失败：' + e.message)
    }
  }

  async function handleActionSubmit(values: any) {
    try {
      const data = {
        ...values,
        review_id: id,
        due_date: values.due_date ? values.due_date.format('YYYY-MM-DD') : null
      }
      if (actionModal.record) {
        await window.api.actionUpdate(actionModal.record.id, data)
        message.success('更新成功')
      } else {
        await window.api.actionCreate(data)
        message.success('新建成功')
      }
      setActionModal({ open: false })
      loadData()
    } catch (e: any) {
      message.error('操作失败：' + e.message)
    }
  }

  async function handleActionDelete(item: ActionItem) {
    try {
      await window.api.actionDelete(item.id)
      message.success('删除成功')
      loadData()
    } catch (e: any) {
      message.error('删除失败：' + e.message)
    }
  }

  async function handleUpload() {
    if (!id) return
    try {
      const filePath = await window.api.dialogOpenFile()
      if (!filePath) return
      const fileName = filePath.split(/[\\/]/).pop() || '文件'
      const result = await window.api.attachmentUpload(id, filePath, fileName, attachCategory)
      message.success('上传成功')
      setAttachments(prev => [result, ...prev])
    } catch (e: any) {
      message.error('上传失败：' + e.message)
    }
  }

  async function handleAttachmentDelete(item: Attachment) {
    try {
      await window.api.attachmentDelete(item.id)
      message.success('删除成功')
      setAttachments(prev => prev.filter(a => a.id !== item.id))
    } catch (e: any) {
      message.error('删除失败：' + e.message)
    }
  }

  function handleAttachmentOpen(item: Attachment) {
    window.api.attachmentOpen(item.file_path)
  }

  if (loading || !review) {
    return <div style={{ padding: 40, textAlign: 'center' }}>加载中...</div>
  }

  const statusInfo = STATUS_MAP[review.status]

  const templateFields = [
    { key: 'trigger_reason', label: '触发原因', index: 1, placeholder: '描述监管介入的导火索，如举报线索、专项检查、数据异常、关联案件牵连等...' },
    { key: 'regulatory_focus', label: '监管关注点', index: 2, placeholder: '监管方重点核查的违法要件、证据方向、法律依据条款...' },
    { key: 'defense_space', label: '企业抗辩空间', index: 3, placeholder: '已采取或可采取的抗辩策略、证据组织、法律适用争议、程序瑕疵等...' },
    { key: 'final_loss', label: '最终损失', index: 4, placeholder: '罚款金额、没收金额、停业影响、信用惩戒、其他经济及商誉损失...' },
    { key: 'avoidable_points', label: '可避免环节', index: 5, placeholder: '回溯全流程中哪个环节存在漏洞、如果完善制度可以避免此次风险...' }
  ]

  return (
    <div style={{ background: '#f0f2f5', minHeight: '100vh' }}>
      <div style={{
        background: '#fff', padding: '16px 24px', borderBottom: '1px solid #f0f0f0',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/reviews')}>
            返回列表
          </Button>
          <Divider type="vertical" style={{ height: 28 }} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
              {review.case_name}
              <Tag color={statusInfo.color} style={{ fontSize: 12 }}>{statusInfo.label}</Tag>
            </div>
            <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
              {review.case_number} {review.regulatory_authority && `· ${review.regulatory_authority}`}
            </div>
          </div>
        </div>
        <Space>
          <Button onClick={() => setEditMode(!editMode)}>
            {editMode ? '切换预览' : '切换编辑'}
          </Button>
          <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveTemplate}>
            保存全部
          </Button>
        </Space>
      </div>

      <div style={{ padding: 24 }}>
        <div className="detail-section">
          <div className="detail-section-header">
            <h3 className="detail-section-title">基本信息</h3>
          </div>
          <div className="detail-section-body">
            <Form layout="horizontal" initialValues={{
              case_number: review.case_number,
              case_name: review.case_name,
              regulatory_authority: review.regulatory_authority,
              penalty_type: review.penalty_type,
              status: review.status,
              closed_at: review.closed_at ? dayjs(review.closed_at) : undefined
            }} onFinish={handleSaveBasic}>
              <Row gutter={24}>
                <Col span={8}>
                  <Form.Item label="案件编号" name="case_number" rules={[{ required: true }]}>
                    <Input disabled={!editMode} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="处罚类型" name="penalty_type">
                    <Select disabled={!editMode} options={PENALTY_TYPES.map(p => ({ value: p, label: p }))} allowClear placeholder="请选择" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="案件状态" name="status">
                    <Select disabled={!editMode} options={Object.entries(STATUS_MAP).map(([v, s]) => ({ value: v, label: s.label }))} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="案件名称" name="case_name" rules={[{ required: true }]}>
                    <Input disabled={!editMode} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="监管机关" name="regulatory_authority">
                    <Input disabled={!editMode} placeholder="如：XX市市场监督管理局" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="结案日期" name="closed_at">
                    <DatePicker style={{ width: '100%' }} disabled={!editMode} />
                  </Form.Item>
                </Col>
              </Row>
              {editMode && (
                <Form.Item>
                  <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>保存基本信息</Button>
                </Form.Item>
              )}
            </Form>
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-header">
            <h3 className="detail-section-title">复盘模板 · 五栏填写</h3>
          </div>
          <div className="detail-section-body">
            {templateFields.map(field => (
              <div className="template-field" key={field.key}>
                <div className="template-field-label">
                  <span className="field-index">{field.index}</span>
                  {field.label}
                </div>
                {editMode ? (
                  <TextArea
                    rows={4}
                    placeholder={field.placeholder}
                    value={(review as any)[field.key] || ''}
                    onChange={(e) => setReview({ ...review!, [field.key]: e.target.value } as Review)}
                  />
                ) : (
                  <div style={{
                    padding: '12px 16px', background: '#fafafa', borderRadius: 4,
                    fontSize: 14, color: '#1f1f1f', lineHeight: 1.8, whiteSpace: 'pre-wrap'
                  }}>
                    {(review as any)[field.key] || <span style={{ color: '#bfbfbf' }}>（未填写）</span>}
                  </div>
                )}
              </div>
            ))}
            <div className="template-field">
              <div className="template-field-label">
                <span className="field-index" style={{ background: '#389e0d' }}>6</span>
                总结与启示
              </div>
              {editMode ? (
                <TextArea
                  rows={3}
                  placeholder="本次案件整体复盘总结、制度层面的改进方向..."
                  value={review.summary || ''}
                  onChange={(e) => setReview({ ...review!, summary: e.target.value })}
                />
              ) : (
                <div style={{
                  padding: '12px 16px', background: '#fafafa', borderRadius: 4,
                  fontSize: 14, color: '#1f1f1f', lineHeight: 1.8, whiteSpace: 'pre-wrap'
                }}>
                  {review.summary || <span style={{ color: '#bfbfbf' }}>（未填写）</span>}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-header">
            <h3 className="detail-section-title">关键节点时间轴</h3>
            {editMode && (
              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setTimelineModal({ open: true })}>
                添加节点
              </Button>
            )}
          </div>
          <div className="detail-section-body">
            {timeline.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📅</div>
                <div className="empty-state-text">暂无时间节点，点击右上角"添加节点"记录立案、听证、处罚等关键里程碑</div>
              </div>
            ) : (
              <Timeline
                mode="left"
                items={timeline.map((item, idx) => {
                  const et = EVENT_TYPES.find(e => e.value === item.event_type) || EVENT_TYPES[7]
                  return {
                    color: et.color as any,
                    label: <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{item.event_date}</div>,
                    children: (
                      <div className="timeline-node">
                        <div className="timeline-node-header">
                          <div>
                            <Tag color={et.color} style={{ marginRight: 8 }}>{et.label}</Tag>
                            <span className="timeline-node-title">{item.title}</span>
                          </div>
                          {editMode && (
                            <Space size="small">
                              <Button type="link" size="small" onClick={() => setTimelineModal({ open: true, record: item })}>编辑</Button>
                              <Popconfirm title="确定删除此节点？" onConfirm={() => handleTimelineDelete(item)}>
                                <Button type="link" size="small" danger>删除</Button>
                              </Popconfirm>
                            </Space>
                          )}
                        </div>
                        {item.description && (
                          <div className="timeline-node-desc">{item.description}</div>
                        )}
                      </div>
                    )
                  }
                })}
              />
            )}
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-header">
            <h3 className="detail-section-title">相关文件材料</h3>
            {editMode && (
              <Space>
                <Select
                  size="small"
                  style={{ width: 130 }}
                  value={attachCategory}
                  onChange={setAttachCategory}
                  options={ATTACHMENT_CATEGORIES.map(c => ({ value: c, label: c }))}
                />
                <Button size="small" icon={<FileAddOutlined />} onClick={handleUpload}>
                  上传文件
                </Button>
              </Space>
            )}
          </div>
          <div className="detail-section-body">
            {attachments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📎</div>
                <div className="empty-state-text">暂无附件，可上传处罚决定书、听证材料、整改报告等文件</div>
              </div>
            ) : (
              <Row gutter={12}>
                {attachments.map(item => (
                  <Col span={12} key={item.id}>
                    <div className="attachment-item">
                      <PaperClipOutlined style={{ color: '#8c8c8c', marginRight: 8 }} />
                      <span className="attachment-item-name" onClick={() => handleAttachmentOpen(item)} title={item.file_name}>
                        {item.file_name}
                      </span>
                      <span className="attachment-item-meta">
                        {item.category} · {item.file_size < 1024 ? `${item.file_size}B` : `${(item.file_size / 1024).toFixed(1)}KB`}
                      </span>
                      {editMode && (
                        <Popconfirm title="确定删除此文件？" onConfirm={() => handleAttachmentDelete(item)}>
                          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      )}
                    </div>
                  </Col>
                ))}
              </Row>
            )}
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-header">
            <h3 className="detail-section-title">责任链梳理</h3>
            {editMode && (
              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setRespModal({ open: true })}>
                添加责任
              </Button>
            )}
          </div>
          <div className="detail-section-body">
            {responsibilities.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">👥</div>
                <div className="empty-state-text">尚未梳理责任链，可按部门/岗位明确各环节责任归属与等级</div>
              </div>
            ) : (
              <Row gutter={12}>
                {responsibilities.map(item => {
                  const lv = RESPONSIBILITY_LEVEL_MAP[item.level]
                  return (
                    <Col span={8} key={item.id}>
                      <div className="responsibility-card">
                        <div className="responsibility-card-header">
                          <div>
                            <span className="responsibility-dept"><TeamOutlined /> {item.department}</span>
                            {item.role && <span style={{ marginLeft: 8, fontSize: 12, color: '#8c8c8c' }}>{item.role}</span>}
                          </div>
                          <Tag color={lv.color}>{lv.label}</Tag>
                        </div>
                        {item.person && (
                          <div className="responsibility-person">责任人：{item.person}</div>
                        )}
                        {item.responsibility && (
                          <div className="responsibility-text">{item.responsibility}</div>
                        )}
                        {editMode && (
                          <Space size="small" style={{ marginTop: 4 }}>
                            <Button type="link" size="small" onClick={() => setRespModal({ open: true, record: item })}>编辑</Button>
                            <Popconfirm title="确定删除？" onConfirm={() => handleRespDelete(item)}>
                              <Button type="link" size="small" danger>删除</Button>
                            </Popconfirm>
                          </Space>
                        )}
                      </div>
                    </Col>
                  )
                })}
              </Row>
            )}
          </div>
        </div>

        <div className="detail-section">
          <div className="detail-section-header">
            <h3 className="detail-section-title">改进事项跟踪</h3>
            {editMode && (
              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setActionModal({ open: true })}>
                创建改进事项
              </Button>
            )}
          </div>
          <div className="detail-section-body">
            {actions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">✅</div>
                <div className="empty-state-text">尚未生成改进事项，可将复盘结论转化为具体行动项分配给对应部门</div>
              </div>
            ) : (
              <Table
                rowKey="id"
                dataSource={actions}
                pagination={false}
                columns={[
                  {
                    title: '事项',
                    dataIndex: 'title',
                    key: 'title',
                    render: (v: string, record: ActionItem) => (
                      <div>
                        <div style={{ fontWeight: 500 }}>{v}</div>
                        {record.description && (
                          <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{record.description}</div>
                        )}
                      </div>
                    )
                  },
                  {
                    title: '负责部门/人',
                    dataIndex: 'assignee_department',
                    key: 'assignee',
                    width: 160,
                    render: (_: any, record: ActionItem) => (
                      <div>
                        <div>{record.assignee_department || '-'}</div>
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
                    width: 90,
                    render: (v: string) => {
                      const s = ACTION_STATUS_MAP[v]
                      return <Tag color={s.color}>{s.label}</Tag>
                    }
                  },
                  {
                    title: '截止日期',
                    dataIndex: 'due_date',
                    key: 'due_date',
                    width: 110,
                    render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD') : '-'
                  },
                  {
                    title: '操作',
                    key: 'actions',
                    width: 120,
                    render: (_: any, record: ActionItem) => editMode ? (
                      <Space size="small">
                        <Button type="link" size="small" onClick={() => setActionModal({ open: true, record })}>编辑</Button>
                        <Popconfirm title="确定删除？" onConfirm={() => handleActionDelete(record)}>
                          <Button type="link" size="small" danger>删除</Button>
                        </Popconfirm>
                      </Space>
                    ) : null
                  }
                ]}
              />
            )}
          </div>
        </div>
      </div>

      <Modal
        title={timelineModal.record ? '编辑时间节点' : '添加时间节点'}
        open={timelineModal.open}
        onCancel={() => setTimelineModal({ open: false })}
        footer={null}
        maskClosable={false}
      >
        <Form layout="vertical" onFinish={handleTimelineSubmit} initialValues={{
          event_type: timelineModal.record?.event_type,
          event_date: timelineModal.record?.event_date ? dayjs(timelineModal.record.event_date) : dayjs(),
          title: timelineModal.record?.title,
          description: timelineModal.record?.description,
          sort_order: timelineModal.record?.sort_order || 0
        }}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="节点类型" name="event_type" rules={[{ required: true }]}>
                <Select options={EVENT_TYPES.map(e => ({ value: e.value, label: e.label }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="日期" name="event_date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="标题" name="title" rules={[{ required: true }]}>
            <Input placeholder="如：收到立案通知书" />
          </Form.Item>
          <Form.Item label="说明" name="description">
            <TextArea rows={3} placeholder="具体情况说明、应对措施等（可选）" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setTimelineModal({ open: false })}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={respModal.record ? '编辑责任' : '添加责任'}
        open={respModal.open}
        onCancel={() => setRespModal({ open: false })}
        footer={null}
        maskClosable={false}
      >
        <Form layout="vertical" onFinish={handleRespSubmit} initialValues={{
          department: respModal.record?.department,
          role: respModal.record?.role,
          person: respModal.record?.person,
          responsibility: respModal.record?.responsibility,
          level: respModal.record?.level || 'medium',
          sort_order: respModal.record?.sort_order || 0
        }}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="部门" name="department" rules={[{ required: true }]}>
                <Select options={DEPARTMENTS.map(d => ({ value: d, label: d }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="责任等级" name="level">
                <Select options={Object.entries(RESPONSIBILITY_LEVEL_MAP).map(([v, l]) => ({ value: v, label: l.label }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="岗位/角色" name="role">
                <Input placeholder="如：合规专员" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="责任人" name="person">
                <Input placeholder="如：张三" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="责任说明" name="responsibility">
            <TextArea rows={3} placeholder="该部门/岗位在此案件中应承担的具体责任..." />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setRespModal({ open: false })}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={actionModal.record ? '编辑改进事项' : '创建改进事项'}
        open={actionModal.open}
        onCancel={() => setActionModal({ open: false })}
        footer={null}
        maskClosable={false}
        width={560}
      >
        <Form layout="vertical" onFinish={handleActionSubmit} initialValues={{
          title: actionModal.record?.title,
          description: actionModal.record?.description,
          assignee_department: actionModal.record?.assignee_department,
          assignee_person: actionModal.record?.assignee_person,
          priority: actionModal.record?.priority || 'medium',
          status: actionModal.record?.status || 'pending',
          due_date: actionModal.record?.due_date ? dayjs(actionModal.record.due_date) : undefined
        }}>
          <Form.Item label="事项标题" name="title" rules={[{ required: true }]}>
            <Input placeholder="如：修订客户数据安全管理制度" />
          </Form.Item>
          <Form.Item label="详细描述" name="description">
            <TextArea rows={3} placeholder="具体要求、预期成果..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="负责部门" name="assignee_department">
                <Select options={DEPARTMENTS.map(d => ({ value: d, label: d }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="负责人" name="assignee_person">
                <Input />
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
              <Button onClick={() => setActionModal({ open: false })}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ReviewDetail
