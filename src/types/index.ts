export interface Review {
  id: string
  case_number: string
  case_name: string
  regulatory_authority: string
  penalty_type: string
  trigger_reason: string
  regulatory_focus: string
  defense_space: string
  final_loss: string
  avoidable_points: string
  summary: string
  status: 'draft' | 'reviewing' | 'closed'
  created_at: string
  updated_at: string
  closed_at?: string
}

export interface TimelineEvent {
  id: string
  review_id: string
  event_type: string
  event_date: string
  title: string
  description: string
  sort_order: number
  created_at: string
}

export interface Attachment {
  id: string
  review_id: string
  file_name: string
  file_path: string
  file_type: string
  file_size: number
  category: string
  uploaded_at: string
}

export interface ResponsibilityLink {
  id: string
  review_id: string
  department: string
  role: string
  person: string
  responsibility: string
  level: 'low' | 'medium' | 'high'
  sort_order: number
  created_at: string
}

export interface ActionItem {
  id: string
  review_id?: string
  review_name?: string
  title: string
  description: string
  assignee_department: string
  assignee_person: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  due_date?: string
  completed_at?: string
  created_at: string
  updated_at: string
}

export interface StatsOverview {
  totalReviews: number
  draftReviews: number
  closedReviews: number
  pendingActions: number
  completedActions: number
}

export const EVENT_TYPES = [
  { value: 'inspection', label: '立案检查', color: 'orange' },
  { value: 'evidence', label: '证据提交', color: 'cyan' },
  { value: 'hearing', label: '听证/陈述', color: 'purple' },
  { value: 'decision', label: '处罚决定', color: 'red' },
  { value: 'review', label: '行政复议', color: 'blue' },
  { value: 'payment', label: '缴款执行', color: 'green' },
  { value: 'rectification', label: '整改验收', color: 'geekblue' },
  { value: 'other', label: '其他节点', color: 'default' }
]

export const PENALTY_TYPES = [
  '警告', '通报批评', '罚款', '没收违法所得', '责令停产停业',
  '暂扣许可证', '吊销许可证', '行政拘留', '其他'
]

export const DEPARTMENTS = [
  '法务部', '合同部', '销售部', '人力资源部', '数据安全部',
  '财务部', '合规部', '技术部', '运营部', '其他'
]

export const STATUS_MAP: Record<string, { label: string; color: string }> = {
  draft: { label: '草稿', color: 'default' },
  reviewing: { label: '复盘中', color: 'processing' },
  closed: { label: '已结案', color: 'success' }
}

export const ACTION_STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '待处理', color: 'warning' },
  in_progress: { label: '进行中', color: 'processing' },
  completed: { label: '已完成', color: 'success' },
  cancelled: { label: '已取消', color: 'default' }
}

export const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  low: { label: '低', color: 'default' },
  medium: { label: '中', color: 'blue' },
  high: { label: '高', color: 'red' }
}

export const RESPONSIBILITY_LEVEL_MAP: Record<string, { label: string; color: string }> = {
  low: { label: '间接责任', color: 'default' },
  medium: { label: '主要责任', color: 'orange' },
  high: { label: '直接责任', color: 'red' }
}

export const ATTACHMENT_CATEGORIES = [
  '处罚决定书', '立案通知', '听证材料', '证据材料', '整改报告', '缴款凭证', '其他'
]
